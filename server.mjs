import http from 'node:http';
import { readFile, writeFile, mkdir, rename, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const DATA = process.env.DATA_DIR || path.join(ROOT, '.local-data');
const UPLOADS = path.join(DATA, 'uploads');
const STORE = path.join(DATA, 'content.json');
const args = process.argv.slice(2);
const arg = (name) => args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const PORT = Number(arg('--port') || process.env.PORT || 3000);
const HOST = arg('--host') || process.env.HOST || '127.0.0.1';
await mkdir(UPLOADS, { recursive: true });
let db;
try { db = JSON.parse(await readFile(STORE, 'utf8')); }
catch (error) {
  if (error.code !== 'ENOENT') throw error;
  db = { ...JSON.parse(await readFile(path.join(ROOT, 'data/seed.json'), 'utf8')), inquiries: [] };
  await writeFile(STORE, JSON.stringify(db, null, 2));
}
let credential;
try { credential = JSON.parse(await readFile(path.join(DATA, 'admin.json'), 'utf8')); }
catch (error) {
  if (error.code !== 'ENOENT') throw error;
  const salt = randomBytes(32).toString('hex');
  credential = {
    username: process.env.ADMIN_USER || 'admin', salt,
    hash: scryptSync(process.env.ADMIN_PASSWORD || 'InOutPreview!26', salt, 64).toString('hex'),
  };
  await writeFile(path.join(DATA, 'admin.json'), JSON.stringify(credential), { mode: 0o600 });
}
const sessions = new Map();
const limits = new Map();
let queue = Promise.resolve();
async function mutate(fn) {
  const work = queue.then(async () => {
    const next = structuredClone(db);
    const result = fn(next);
    const tmp = STORE + '.tmp';
    await writeFile(tmp, JSON.stringify(next, null, 2));
    await rename(tmp, STORE);
    db = next;
    return result;
  });
  queue = work.catch(() => {});
  return work;
}
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const bad = (message) => { throw new HttpError(400, message); };
const clean = (value, max = 300) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const slugify = (value) => clean(value, 140).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';
const unique = (items) => [...new Set(Array.isArray(items) ? items.filter(x => typeof x === 'string') : [])];
const safeImage = (src) => typeof src === 'string' && /^\/(assets|uploads)\/[a-zA-Z0-9_.-]+\.(?:jpg|jpeg|png|webp)$/i.test(src);
function rateLimit(req, scope, max, window = 900000) {
  const key = scope + ':' + req.socket.remoteAddress;
  const now = Date.now();
  let item = limits.get(key);
  if (!item || item.reset < now) { item = { count: 0, reset: now + window }; limits.set(key, item); }
  if (++item.count > max) throw new HttpError(429, 'Too many attempts. Please try again later.');
  if (limits.size > 1000) for (const [k,v] of limits) if (v.reset < now) limits.delete(k);
}
function session(req) {
  const token = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith('inout_session='))?.slice(14);
  const value = token && sessions.get(token);
  if (value && value.expires > Date.now()) return { ...value, token };
  if (token) sessions.delete(token);
  return null;
}
function requireAdmin(req, write = false) {
  const s = session(req);
  if (!s) throw new HttpError(401, 'Please sign in to continue.');
  if (write && req.headers['x-csrf-token'] !== s.csrf) throw new HttpError(403, 'Your session needs to be refreshed. Please sign in again.');
  return s;
}
function checkOrigin(req) {
  if (!req.headers.origin) return;
  let origin;
  try { origin = new URL(req.headers.origin); } catch { throw new HttpError(403, 'Invalid request origin.'); }
  const forwarded = clean(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
  if (![req.headers.host, forwarded].includes(origin.host)) throw new HttpError(403, 'Requests must come from this website.');
}
async function body(req, max = 1024 * 1024) {
  let length = 0; const chunks = [];
  for await (const chunk of req) { length += chunk.length; if (length > max) throw new HttpError(413, 'This file or request is too large.'); chunks.push(chunk); }
  try { const parsed = JSON.parse(Buffer.concat(chunks).toString() || '{}'); if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) bad('Please send a valid object.'); return parsed; }
  catch { bad('Please send a valid request.'); }
}
function json(res, value, status = 200, extra = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
  res.end(JSON.stringify(value));
}
function categoryInput(raw, old, state) {
  const title = clean(raw.title, 100);
  if (!title) bad('A service category needs a name.');
  const id = old?.id || slugify(title) + '-' + randomBytes(3).toString('hex');
  const otherTaskIds = new Set(state.categories.filter(c => c.id !== id).flatMap(c => c.tasks.map(t => t.id)));
  const tasks = (Array.isArray(raw.tasks) ? raw.tasks : []).slice(0, 80).map(t => ({ id: old?.tasks.find(x => x.id === t.id)?.id || id + '-' + randomBytes(4).toString('hex'), title: clean(t.title, 160) })).filter(t => t.title);
  if (new Set(tasks.map(t => t.id)).size !== tasks.length || tasks.some(t => otherTaskIds.has(t.id))) bad('Job identifiers must be unique.');
  return { id, title, shortTitle: clean(raw.shortTitle, 60) || title, description: clean(raw.description, 1000), group: ['Interiors','Exteriors','Systems & repairs','Commercial'].includes(raw.group) ? raw.group : 'Interiors', icon: clean(raw.icon, 40) || 'home', image: safeImage(raw.image) ? raw.image : '/assets/detail.jpg', tasks };
}
function postInput(raw, old, state) {
  const title = clean(raw.title, 150); if (!title) bad('Give your story a title.');
  const categoryIds = unique(raw.categoryIds).filter(id => state.categories.some(c => c.id === id));
  const taskIds = unique(raw.taskIds).filter(id => state.categories.some(c => categoryIds.includes(c.id) && c.tasks.some(t => t.id === id)));
  const gallery = (Array.isArray(raw.gallery) ? raw.gallery : []).slice(0, 30).map(g => ({ id: clean(g.id, 100) || randomUUID(), src: safeImage(g.src) ? g.src : '', alt: clean(g.alt, 250) || title, caption: clean(g.caption, 400) })).filter(g => g.src);
  if (new Set(gallery.map(g => g.id)).size !== gallery.length) bad('Each album photo needs a unique identifier.');
  const status = raw.status === 'published' ? 'published' : 'draft';
  if (status === 'published' && !gallery.length) bad('Add at least one photo before publishing.');
  if (status === 'published' && !categoryIds.length) bad('Choose at least one service category before publishing.');
  const id = old?.id || randomUUID();
  let slug = slugify(raw.slug || title);
  if (state.posts.some(p => p.slug === slug && p.id !== id)) slug += '-' + id.slice(0, 6);
  return { id, slug, title, excerpt: clean(raw.excerpt, 500), body: clean(raw.body, 30000), categoryIds, taskIds, gallery, coverId: gallery.some(g => g.id === raw.coverId) ? raw.coverId : gallery[0]?.id || '', status, publishedAt: /^\d{4}-\d{2}-\d{2}$/.test(raw.publishedAt || '') ? raw.publishedAt : new Date().toISOString().slice(0,10), featured: Boolean(raw.featured), isDemo: Boolean(raw.isDemo), updatedAt: new Date().toISOString() };
}
async function api(req, res, pathname) {
  const method = req.method;
  if (!['GET','HEAD'].includes(method)) checkOrigin(req);
  if (pathname === '/api/content' && method === 'GET') return json(res, { categories: db.categories, posts: db.posts.filter(p => p.status === 'published'), settings: db.settings, preview: true });
  if (pathname === '/api/session' && method === 'GET') { const s = session(req); return json(res, { authenticated: Boolean(s), csrf: s?.csrf || '' }); }
  if (pathname === '/api/login' && method === 'POST') {
    rateLimit(req, 'login', 20);
    const input = await body(req, 8192);
    const valid = typeof input.password === 'string' && input.password.length < 1024 && timingSafeEqual(scryptSync(input.password, credential.salt, 64), Buffer.from(credential.hash, 'hex'));
    if (input.username !== credential.username || !valid) throw new HttpError(401, 'The username or password is not correct.');
    const token = randomBytes(32).toString('hex'); const csrf = randomBytes(24).toString('hex');
    for (const [key,value] of sessions) if (value.expires <= Date.now()) sessions.delete(key);
    sessions.set(token, { csrf, expires: Date.now() + 8 * 3600000 });
    return json(res, { authenticated: true, csrf }, 200, { 'Set-Cookie': `inout_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}` });
  }
  if (pathname === '/api/logout' && method === 'POST') {
    const s = requireAdmin(req, true); sessions.delete(s.token);
    return json(res, { ok: true }, 200, { 'Set-Cookie': 'inout_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' });
  }
  if (pathname === '/api/inquiries' && method === 'POST') {
    rateLimit(req, 'inquiry', 30);
    const raw = await body(req, 32000);
    if (raw.website) return json(res, { ok: true, preview: true });
    const name = clean(raw.name, 150), email = clean(raw.email, 250), description = clean(raw.description, 5000);
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || description.length < 10 || raw.consent !== true) bad('Please add your name, a valid email, at least 10 characters about your project, and permission to contact you.');
    const inquiry = { id: randomUUID(), name, email, phone: clean(raw.phone, 50), postcode: clean(raw.postcode, 30), description, categoryIds: unique(raw.categoryIds).filter(id => db.categories.some(c => c.id === id)), timeline: clean(raw.timeline, 100), budget: clean(raw.budget, 100), status: 'new', createdAt: new Date().toISOString(), deliveryStatus: 'demo-saved' };
    await mutate(next => { next.inquiries.unshift(inquiry); });
    return json(res, { ok: true, id: inquiry.id, preview: true, message: 'Your request is saved in the demo inbox. Email delivery is not connected yet.' }, 201);
  }
  if (!pathname.startsWith('/api/admin')) throw new HttpError(404, 'This page could not be found.');
  const s = requireAdmin(req, method !== 'GET');
  if (pathname === '/api/admin' && method === 'GET') return json(res, { ...db, csrf: s.csrf, preview: true });
  if (pathname === '/api/admin/export' && method === 'GET') return json(res, db, 200, { 'Content-Disposition': 'attachment; filename="in-and-out-content.json"' });
  if (pathname === '/api/admin/uploads' && method === 'POST') {
    const input = await body(req, 12 * 1024 * 1024);
    const match = typeof input.data === 'string' && input.data.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) bad('Please choose a JPG, PNG, or WebP image.');
    const bytes = Buffer.from(match[2], 'base64');
    if (bytes.length > 8 * 1024 * 1024 || bytes.length < 12) bad('Each image must be less than 8 MB.');
    const detected = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff ? 'jpeg' : bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'png' : bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP' ? 'webp' : '';
    if (detected !== match[1]) bad('The image type could not be verified.');
    const file = randomUUID() + '.' + (detected === 'jpeg' ? 'jpg' : detected);
    await writeFile(path.join(UPLOADS, file), bytes);
    return json(res, { id: randomUUID(), src: '/uploads/' + file, alt: clean(input.name, 250).replace(/\.[^.]+$/, ''), caption: '' }, 201);
  }
  if (pathname === '/api/admin/posts' && method === 'POST') {
    const raw = await body(req); const post = await mutate(next => { const p = postInput(raw, null, next); next.posts.unshift(p); return p; }); return json(res, post, 201);
  }
  let match = pathname.match(/^\/api\/admin\/posts\/([\w-]+)$/);
  if (match && ['PUT','DELETE'].includes(method)) {
    const raw = method === 'PUT' ? await body(req) : null;
    const result = await mutate(next => {
      const index = next.posts.findIndex(p => p.id === match[1]); if (index < 0) throw new HttpError(404, 'Story not found.');
      if (method === 'DELETE') { next.posts.splice(index, 1); return { ok: true }; }
      next.posts[index] = postInput(raw, next.posts[index], next); return next.posts[index];
    }); return json(res, result);
  }
  if (pathname === '/api/admin/categories' && method === 'POST') {
    const raw = await body(req); const category = await mutate(next => { const c = categoryInput(raw, null, next); next.categories.push(c); return c; }); return json(res, category, 201);
  }
  match = pathname.match(/^\/api\/admin\/categories\/([\w-]+)$/);
  if (match && ['PUT','DELETE'].includes(method)) {
    const raw = method === 'PUT' ? await body(req) : null;
    const result = await mutate(next => {
      const index = next.categories.findIndex(c => c.id === match[1]); if (index < 0) throw new HttpError(404, 'Category not found.');
      const old = next.categories[index];
      if (method === 'DELETE') next.categories.splice(index, 1); else next.categories[index] = categoryInput(raw, old, next);
      const categories = new Set(next.categories.map(c => c.id)), tasks = new Set(next.categories.flatMap(c => c.tasks.map(t => t.id)));
      for (const p of next.posts) { p.categoryIds = p.categoryIds.filter(id => categories.has(id)); p.taskIds = p.taskIds.filter(id => tasks.has(id)); }
      for (const inquiry of next.inquiries) inquiry.categoryIds = inquiry.categoryIds.filter(id => categories.has(id));
      return method === 'DELETE' ? { ok: true } : next.categories[index];
    }); return json(res, result);
  }
  match = pathname.match(/^\/api\/admin\/inquiries\/([\w-]+)$/);
  if (match && ['PATCH','DELETE'].includes(method)) {
    const raw = method === 'PATCH' ? await body(req, 8192) : null;
    const result = await mutate(next => {
      const index = next.inquiries.findIndex(i => i.id === match[1]); if (index < 0) throw new HttpError(404, 'Request not found.');
      if (method === 'DELETE') { next.inquiries.splice(index,1); return { ok: true }; }
      if (!['new','contacted','archived'].includes(raw.status)) bad('Choose a valid request status.');
      next.inquiries[index].status = raw.status; return next.inquiries[index];
    }); return json(res, result);
  }
  if (pathname === '/api/admin/settings' && method === 'PUT') {
    const raw = await body(req, 32000);
    const settings = await mutate(next => { next.settings = { ...next.settings, companyName: clean(raw.companyName, 100) || 'In & Out', companySubtitle: clean(raw.companySubtitle, 100) || 'Services and Solutions', tagline: clean(raw.tagline, 160), email: clean(raw.email,250), phone: clean(raw.phone,50), serviceArea: clean(raw.serviceArea,200), about: clean(raw.about,5000) }; return next.settings; });
    return json(res, settings);
  }
  throw new HttpError(404, 'This action could not be found.');
}
const types = { '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.ico':'image/x-icon' };
const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'");
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (pathname.startsWith('/api/')) return await api(req, res, pathname);
    if (!['GET','HEAD'].includes(req.method)) throw new HttpError(405, 'Method not allowed.');
    let file;
    if (pathname.startsWith('/uploads/')) {
      if (!/^\/uploads\/[a-f0-9-]+\.(jpg|png|webp)$/.test(pathname)) throw new HttpError(404, 'Image not found.');
      file = path.join(UPLOADS, path.basename(pathname));
    } else {
      file = path.resolve(PUBLIC, '.' + pathname);
      if (file !== PUBLIC && !file.startsWith(PUBLIC + path.sep)) throw new HttpError(403, 'Access denied.');
      if (!path.extname(pathname)) file = path.join(PUBLIC, 'index.html');
    }
    let bytes;
    try { if (!(await stat(file)).isFile()) throw new Error(); bytes = await readFile(file); }
    catch { throw new HttpError(404, 'File not found.'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': ['.html','.js','.css'].includes(path.extname(file)) ? 'no-store' : 'public, max-age=3600', 'Content-Length': bytes.length });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch (error) {
    if (!error.status) console.error(error.message);
    if (!res.headersSent) json(res, { error: error.status ? error.message : 'Something went wrong. Please try again.' }, error.status || 500);
    else res.end();
  }
});
server.listen(PORT, HOST, () => console.log(`In & Out local preview: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}\nAdmin: /admin · first-run demo username: admin · password: InOutPreview!26\nRequests are saved locally; no email, DNS, or hosting integrations are active.`));
