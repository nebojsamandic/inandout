import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const testPassword = 'FixturePassword!37';
const pngBytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=', 'base64');

async function freePort() {
  const socket = net.createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise((resolve, reject) => socket.close(error => error ? reject(error) : resolve()));
  return port;
}

// This fixture always uses an isolated temporary data directory. It does not
// touch the running visual preview, production content, or the default data.
test('Local CMS workflows, authorization, media and durable content', { timeout: 30000 }, async t => {
  const directory = await mkdtemp(path.join(tmpdir(), 'inout-cms-test-'));
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  let process;
  let cookie = '';
  let csrf = '';
  let category;
  let post;
  let upload;
  let inquiry;
  let preservedCategory;
  let preservedPost;

  async function start() {
    process = spawn(globalThis.process.execPath, [path.join(root, 'server.mjs'), '--port', String(port)], {
      cwd: root,
      env: { ...globalThis.process.env, DATA_DIR: directory, ADMIN_USER: 'fixture-admin', ADMIN_PASSWORD: testPassword, HOST: '127.0.0.1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let logs = '';
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Test fixture did not start. ${logs}`)), 5000);
      process.stdout.on('data', chunk => {
        logs += chunk;
        if (logs.includes('local preview:')) { clearTimeout(timer); resolve(); }
      });
      process.stderr.on('data', chunk => { logs += chunk; });
      process.once('error', error => { clearTimeout(timer); reject(error); });
      process.once('exit', code => { clearTimeout(timer); reject(new Error(`Test fixture exited (${code}). ${logs}`)); });
    });
  }
  async function stop() {
    if (!process || process.exitCode !== null) return;
    const exited = once(process, 'exit');
    process.kill('SIGTERM');
    await exited;
    process = null;
  }
  async function request(route, { method = 'GET', data, admin = false, token = true, headers = {} } = {}) {
    const response = await fetch(base + route, {
      method,
      headers: { ...(data === undefined ? {} : { 'Content-Type': 'application/json' }), ...(admin ? { Cookie: cookie, ...(token ? { 'X-CSRF-Token': csrf } : {}) } : {}), ...headers },
      ...(data === undefined ? {} : { body: JSON.stringify(data) }),
    });
    const result = await response.json();
    return { response, result };
  }
  async function login() {
    const { response, result } = await request('/api/login', { method: 'POST', data: { username: 'fixture-admin', password: testPassword } });
    assert.equal(response.status, 200);
    assert.equal(result.authenticated, true);
    assert.ok(result.csrf);
    const setCookie = response.headers.get('set-cookie');
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Strict/i);
    cookie = setCookie.split(';')[0];
    csrf = result.csrf;
  }
  t.after(async () => { await stop(); await rm(directory, { recursive: true, force: true }); });
  await start();

  await t.test('Public content is available; admin data and writes require a session', async () => {
    const publicResult = await request('/api/content');
    assert.equal(publicResult.response.status, 200);
    assert.ok(publicResult.result.categories.length > 0);
    assert.ok(publicResult.result.posts.every(item => item.status === 'published'));
    assert.equal('inquiries' in publicResult.result, false);
    for (const [route, method] of [['/api/admin', 'GET'], ['/api/admin/export', 'GET'], ['/api/admin/posts', 'POST'], ['/api/admin/uploads', 'POST']]) {
      const denied = await request(route, { method, ...(method === 'POST' ? { data: {} } : {}) });
      assert.equal(denied.response.status, 401, `${method} ${route}`);
    }
    const denied = await request('/api/login', { method: 'POST', data: { username: 'fixture-admin', password: 'wrong-password' } });
    assert.equal(denied.response.status, 401);
  });

  await t.test('Login establishes a session and write requests require CSRF and a valid origin', async () => {
    await login();
    const session = await request('/api/session', { admin: true });
    assert.equal(session.result.authenticated, true);
    assert.equal(session.result.csrf, csrf);
    const noToken = await request('/api/admin/categories', { method: 'POST', data: { title: 'No token' }, admin: true, token: false });
    assert.equal(noToken.response.status, 403);
    const wrongOrigin = await request('/api/admin/categories', { method: 'POST', data: { title: 'Wrong origin' }, admin: true, headers: { Origin: 'https://unrelated.example' } });
    assert.equal(wrongOrigin.response.status, 403);
  });

  await t.test('Services and jobs can be created and used as project tags', async () => {
    const created = await request('/api/admin/categories', { method: 'POST', admin: true, data: {
      title: 'Fixture Renovations', description: 'A test service category', group: 'Interiors', image: '/assets/kitchen.jpg',
      tasks: [{ title: 'Tile installation' }, { title: 'Cabinet installation' }],
    } });
    assert.equal(created.response.status, 201);
    category = created.result;
    assert.equal(category.tasks.length, 2);
    assert.notEqual(category.tasks[0].id, category.tasks[1].id);
    const createdPost = await request('/api/admin/posts', { method: 'POST', admin: true, data: {
      title: 'Fixture project album', excerpt: 'A test project', body: 'A local test project that can be edited and published.', status: 'draft',
      categoryIds: [category.id], taskIds: category.tasks.map(item => item.id), gallery: [],
    } });
    assert.equal(createdPost.response.status, 201);
    post = createdPost.result;
    assert.deepEqual(post.categoryIds, [category.id]);
    assert.deepEqual(post.taskIds, category.tasks.map(item => item.id));
    assert.equal((await request('/api/content')).result.posts.some(item => item.id === post.id), false);
    assert.equal((await request('/api/admin', { admin: true })).result.posts.some(item => item.id === post.id), true);
  });

  await t.test('PNG and JPEG photos upload and are readable; SVG and false image types are rejected', async () => {
    const png = await request('/api/admin/uploads', { method: 'POST', admin: true, data: { name: 'Fixture photo.png', data: `data:image/png;base64,${pngBytes.toString('base64')}` } });
    assert.equal(png.response.status, 201);
    upload = png.result;
    const downloaded = await fetch(base + upload.src);
    assert.equal(downloaded.status, 200);
    assert.equal(downloaded.headers.get('content-type'), 'image/png');
    assert.deepEqual(Buffer.from(await downloaded.arrayBuffer()), pngBytes);
    const jpgBytes = await readFile(path.join(root, 'public/assets/kitchen.jpg'));
    const jpg = await request('/api/admin/uploads', { method: 'POST', admin: true, data: { name: 'Kitchen reference.jpg', data: `data:image/jpeg;base64,${jpgBytes.toString('base64')}` } });
    assert.equal(jpg.response.status, 201);
    assert.match(jpg.result.src, /\.jpg$/);
    const svg = await request('/api/admin/uploads', { method: 'POST', admin: true, data: { name: 'unsafe.svg', data: `data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>').toString('base64')}` } });
    assert.equal(svg.response.status, 400);
    const wrongType = await request('/api/admin/uploads', { method: 'POST', admin: true, data: { name: 'pretend.png', data: `data:image/png;base64,${Buffer.from('This is not an image file.').toString('base64')}` } });
    assert.equal(wrongType.response.status, 400);
  });

  await t.test('Drafts can be edited, published and returned to draft without leaking publicly', async () => {
    const invalid = await request(`/api/admin/posts/${post.id}`, { method: 'PUT', admin: true, data: { ...post, status: 'published' } });
    assert.equal(invalid.response.status, 400, 'Publishing requires at least one photo');
    const published = await request(`/api/admin/posts/${post.id}`, { method: 'PUT', admin: true, data: { ...post, title: 'Updated fixture project', status: 'published', gallery: [upload], coverId: upload.id } });
    assert.equal(published.response.status, 200);
    post = published.result;
    const visible = (await request('/api/content')).result.posts.find(item => item.id === post.id);
    assert.equal(visible.title, 'Updated fixture project');
    assert.equal(visible.coverId, upload.id);
    const draft = await request(`/api/admin/posts/${post.id}`, { method: 'PUT', admin: true, data: { ...post, status: 'draft' } });
    assert.equal(draft.response.status, 200);
    post = draft.result;
    assert.equal((await request('/api/content')).result.posts.some(item => item.id === post.id), false);
  });

  await t.test('Customer inquiries validate required fields, save in the inbox and support status changes', async () => {
    const invalid = await request('/api/inquiries', { method: 'POST', data: { name: 'A customer', email: 'wrong', description: 'Bathroom project', consent: true } });
    assert.equal(invalid.response.status, 400);
    const saved = await request('/api/inquiries', { method: 'POST', data: { name: 'Fixture Customer', email: 'fixture@example.test', description: 'Please discuss a kitchen project with new cabinets.', categoryIds: [category.id], phone: '555-0100', postcode: '10001', consent: true } });
    assert.equal(saved.response.status, 201);
    assert.equal(saved.result.preview, true);
    inquiry = (await request('/api/admin', { admin: true })).result.inquiries.find(item => item.id === saved.result.id);
    assert.equal(inquiry.name, 'Fixture Customer');
    assert.equal(inquiry.deliveryStatus, 'demo-saved');
    assert.deepEqual(inquiry.categoryIds, [category.id]);
    const contacted = await request(`/api/admin/inquiries/${inquiry.id}`, { method: 'PATCH', admin: true, data: { status: 'contacted' } });
    assert.equal(contacted.response.status, 200);
    assert.equal(contacted.result.status, 'contacted');
    const beforeHoneypot = (await request('/api/admin', { admin: true })).result.inquiries.length;
    const bot = await request('/api/inquiries', { method: 'POST', data: { website: 'https://spam.example' } });
    assert.equal(bot.response.status, 200);
    assert.equal((await request('/api/admin', { admin: true })).result.inquiries.length, beforeHoneypot);
  });

  await t.test('Removing a job or service clears its tags; posts can be deleted', async () => {
    const remainingTask = category.tasks[1];
    const editedCategory = await request(`/api/admin/categories/${category.id}`, { method: 'PUT', admin: true, data: { ...category, title: 'Updated fixture service', tasks: [remainingTask] } });
    assert.equal(editedCategory.response.status, 200);
    assert.equal(editedCategory.result.tasks[0].id, remainingTask.id);
    let updatedPost = (await request('/api/admin', { admin: true })).result.posts.find(item => item.id === post.id);
    assert.deepEqual(updatedPost.taskIds, [remainingTask.id]);
    const deletedCategory = await request(`/api/admin/categories/${category.id}`, { method: 'DELETE', admin: true });
    assert.equal(deletedCategory.response.status, 200);
    const content = (await request('/api/admin', { admin: true })).result;
    assert.equal(content.categories.some(item => item.id === category.id), false);
    updatedPost = content.posts.find(item => item.id === post.id);
    assert.deepEqual(updatedPost.categoryIds, []);
    assert.deepEqual(updatedPost.taskIds, []);
    assert.equal((await request(`/api/admin/posts/${post.id}`, { method: 'DELETE', admin: true })).response.status, 200);
    assert.equal((await request('/api/admin', { admin: true })).result.posts.some(item => item.id === post.id), false);
  });

  await t.test('Content, inquiries, credentials and uploaded files survive a server restart', async () => {
    preservedCategory = (await request('/api/admin/categories', { method: 'POST', admin: true, data: { title: 'Persistent service', tasks: [{ title: 'Persistent job' }] } })).result;
    preservedPost = (await request('/api/admin/posts', { method: 'POST', admin: true, data: {
      title: 'Persistent project', body: 'This record must survive a server restart.', status: 'published', gallery: [upload], coverId: upload.id,
      categoryIds: [preservedCategory.id], taskIds: [preservedCategory.tasks[0].id],
    } })).result;
    const settings = (await request('/api/admin', { admin: true })).result.settings;
    assert.equal((await request('/api/admin/settings', { method: 'PUT', admin: true, data: { ...settings, tagline: 'Persistent fixture tagline' } })).response.status, 200);
    await stop();
    await start();
    assert.equal((await request('/api/admin', { admin: true })).response.status, 401, 'A restart invalidates the in-memory session');
    await login();
    const durable = (await request('/api/admin', { admin: true })).result;
    assert.ok(durable.categories.some(item => item.id === preservedCategory.id));
    assert.ok(durable.posts.some(item => item.id === preservedPost.id));
    assert.equal(durable.inquiries.find(item => item.id === inquiry.id).status, 'contacted');
    assert.equal(durable.settings.tagline, 'Persistent fixture tagline');
    assert.ok((await request('/api/content')).result.posts.some(item => item.id === preservedPost.id));
    assert.deepEqual(Buffer.from(await (await fetch(base + upload.src)).arrayBuffer()), pngBytes);
    const exported = await request('/api/admin/export', { admin: true });
    assert.equal(exported.response.status, 200);
    assert.match(exported.response.headers.get('content-disposition'), /attachment/);
    assert.ok(exported.result.posts.some(item => item.id === preservedPost.id));
  });

  await t.test('Logout invalidates the active session', async () => {
    const logout = await request('/api/logout', { method: 'POST', admin: true });
    assert.equal(logout.response.status, 200);
    assert.match(logout.response.headers.get('set-cookie'), /Max-Age=0/);
    assert.equal((await request('/api/admin', { admin: true })).response.status, 401);
    assert.equal((await request('/api/session', { admin: true })).result.authenticated, false);
  });
});
