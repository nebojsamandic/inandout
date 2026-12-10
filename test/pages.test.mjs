import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let runtimeInstance = 0;

// Only pure URL helpers run in this fixture. Browser rendering is checked
// separately; no local server, personal content, or live Pages site is changed.
async function withRuntime(config, href, run) {
  const priorWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const priorLocation = Object.getOwnPropertyDescriptor(globalThis, 'location');
  const priorConfig = Object.getOwnPropertyDescriptor(globalThis, 'INOUT_SITE_CONFIG');
  const location = new URL(href);
  if (config) Object.defineProperty(globalThis, 'INOUT_SITE_CONFIG', { value: config, configurable: true, writable: true });
  else delete globalThis.INOUT_SITE_CONFIG;
  Object.defineProperty(globalThis, 'location', { value: location, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'window', {
    value: { location, ...(config ? { INOUT_SITE_CONFIG: config } : {}) },
    configurable: true, writable: true,
  });
  try {
    const runtime = await import(pathToFileURL(path.join(root, 'public/site-runtime.js')).href + `?test=${++runtimeInstance}`);
    return await run(runtime, location);
  } finally {
    if (priorWindow) Object.defineProperty(globalThis, 'window', priorWindow); else delete globalThis.window;
    if (priorLocation) Object.defineProperty(globalThis, 'location', priorLocation); else delete globalThis.location;
    if (priorConfig) Object.defineProperty(globalThis, 'INOUT_SITE_CONFIG', priorConfig); else delete globalThis.INOUT_SITE_CONFIG;
  }
}

async function allFiles(directory, relative = '') {
  const result = [];
  for (const entry of await readdir(path.join(directory, relative), { withFileTypes: true })) {
    const name = path.join(relative, entry.name);
    if (entry.isDirectory()) result.push(...await allFiles(directory, name));
    else result.push(name.split(path.sep).join('/'));
  }
  return result.sort();
}

test('Local mode retains server routes and asset URLs', async () => {
  await withRuntime(undefined, 'http://localhost:3000/services/kitchen?task=kitchen-tile-backsplashes', runtime => {
    assert.equal(runtime.isPagesPreview, false);
    assert.equal(runtime.currentRoute(), '/services/kitchen?task=kitchen-tile-backsplashes');
    assert.equal(runtime.routeUrl('/blog/a-kitchen-made-for-everyday-living'), '/blog/a-kitchen-made-for-everyday-living');
    assert.equal(runtime.assetUrl('/assets/kitchen.jpg'), '/assets/kitchen.jpg');
  });
});

test('Pages subpath links preserve deep routes and task query strings', async () => {
  await withRuntime({ mode: 'pages', basePath: '/inandout/' }, 'https://example.github.io/inandout/#/services/kitchen?task=kitchen-tile-backsplashes', (runtime, location) => {
    assert.equal(runtime.isPagesPreview, true);
    assert.equal(runtime.currentRoute(), '/services/kitchen?task=kitchen-tile-backsplashes');
    assert.equal(runtime.routeUrl('/services/kitchen?task=kitchen-tile-backsplashes'), '/inandout/#/services/kitchen?task=kitchen-tile-backsplashes');
    assert.equal(runtime.routeUrl('/blog/a-kitchen-made-for-everyday-living'), '/inandout/#/blog/a-kitchen-made-for-everyday-living');
    assert.equal(runtime.routeUrl('/admin'), '/inandout/#/admin');
    assert.equal(runtime.assetUrl('/assets/logo-horizontal.png'), '/inandout/assets/logo-horizontal.png');
    assert.equal(runtime.contentUrl, '/inandout/content.json');
    location.hash = '#/request?service=kitchen';
    assert.equal(runtime.currentRoute(), '/request?service=kitchen');
    location.hash = '#/services/kitchen?task=kitchen-tile-backsplashes';
    assert.equal(runtime.currentRoute(), '/services/kitchen?task=kitchen-tile-backsplashes');
  });
});

test('A nested Pages base keeps assets and navigation inside that deployment', async () => {
  await withRuntime({ mode: 'pages', basePath: '/preview/inandout/' }, 'https://example.github.io/preview/inandout/#/work', runtime => {
    assert.equal(runtime.currentRoute(), '/work');
    assert.equal(runtime.routeUrl('/'), '/preview/inandout/#/');
    assert.equal(runtime.assetUrl('/assets/kitchen.jpg'), '/preview/inandout/assets/kitchen.jpg');
    assert.equal(runtime.contentUrl, '/preview/inandout/content.json');
  });
});

test('The committed Pages source content contains sample projects and no real contact details', async () => {
  const seed = JSON.parse(await readFile(path.join(root, 'data/seed.json'), 'utf8'));
  assert.ok(seed.categories.length > 0);
  assert.ok(seed.posts.length > 0);
  assert.ok(seed.posts.every(post => post.isDemo === true), 'Only clearly marked sample projects belong in this preview');
  for (const field of ['email', 'phone', 'serviceArea']) assert.equal(seed.settings[field], '');
  for (const field of ['inquiries', 'credential', 'credentials', 'sessions', 'csrf', 'admin']) assert.equal(field in seed, false, field);
  for (const post of seed.posts) {
    for (const image of post.gallery) assert.match(image.src, /^\/assets\/[\w.-]+\.(?:jpe?g|png|webp)$/i);
  }
});

test('The public snapshot refuses private upload paths in included sample records', async () => {
  const { publicSnapshot } = await import(pathToFileURL(path.join(root, 'scripts/build-pages.mjs')).href);
  const seed = JSON.parse(await readFile(path.join(root, 'data/seed.json'), 'utf8'));
  const privateGallery = structuredClone(seed);
  privateGallery.posts[0].gallery[0].src = '/uploads/private-client-photo.jpg';
  assert.throws(() => publicSnapshot(privateGallery), /approved|private/i);
  const privateCategory = structuredClone(seed);
  privateCategory.categories[0].image = '/uploads/private-client-photo.jpg';
  assert.throws(() => publicSnapshot(privateCategory), /approved|private/i);
});

test('Pages build emits working subpath resources without reading or publishing local data', { timeout: 20000 }, async t => {
  const temporary = await mkdtemp(path.join(tmpdir(), 'inout-pages-test-'));
  t.after(() => rm(temporary, { recursive: true, force: true }));
  const projectRoot = path.join(temporary, 'source');
  const outDir = path.join(temporary, 'published');
  const secret = 'PRIVATE_CANARY_DO_NOT_PUBLISH_483720';
  await mkdir(projectRoot, { recursive: true });
  await cp(path.join(root, 'public'), path.join(projectRoot, 'public'), { recursive: true });
  await mkdir(path.join(projectRoot, 'data'));
  await mkdir(path.join(projectRoot, '.local-data/uploads'), { recursive: true });
  await writeFile(path.join(projectRoot, '.local-data/content.json'), JSON.stringify({ inquiries: [{ email: secret }], settings: { email: secret } }));
  await writeFile(path.join(projectRoot, '.local-data/admin.json'), JSON.stringify({ username: secret, salt: secret, hash: secret }));
  await writeFile(path.join(projectRoot, '.local-data/uploads/private.jpg'), secret);
  await writeFile(path.join(projectRoot, '.env'), `MAIL_API_KEY=${secret}\n`);
  await writeFile(path.join(projectRoot, 'server.mjs'), secret);
  await writeFile(path.join(projectRoot, 'public/internal-note.txt'), secret);

  const seed = JSON.parse(await readFile(path.join(root, 'data/seed.json'), 'utf8'));
  seed.inquiries = [{ name: secret }];
  seed.credentials = { password: secret };
  seed.settings.internalNote = secret;
  seed.categories[0].internalNote = secret;
  seed.posts[0].internalNote = secret;
  seed.posts.push({ ...structuredClone(seed.posts[0]), id: 'private-draft', slug: 'private-draft', title: secret, status: 'draft' });
  seed.posts.push({ ...structuredClone(seed.posts[0]), id: 'private-real', slug: 'private-real', title: secret, isDemo: false });
  await writeFile(path.join(projectRoot, 'data/seed.json'), JSON.stringify(seed));

  const { buildPages } = await import(pathToFileURL(path.join(root, 'scripts/build-pages.mjs')).href);
  await buildPages({ projectRoot, outDir, basePath: '/inandout/' });
  const files = await allFiles(outDir);
  assert.ok(files.includes('index.html'));
  assert.ok(files.includes('content.json'));
  assert.ok(files.includes('.nojekyll'));
  assert.ok(files.includes('assets/logo-horizontal.png'));
  assert.equal(files.some(file => /(?:^|\/)(?:\.local-data|\.env[^/]*|server\.mjs|admin\.json|internal-note\.txt|uploads)(?:\/|$)/.test(file)), false);
  for (const file of files) {
    const bytes = await readFile(path.join(outDir, file));
    assert.equal(bytes.includes(Buffer.from(secret)), false, `Private fixture data leaked into ${file}`);
  }

  const snapshot = JSON.parse(await readFile(path.join(outDir, 'content.json'), 'utf8'));
  assert.equal('inquiries' in snapshot, false);
  assert.equal('credentials' in snapshot, false);
  assert.ok(snapshot.posts.length > 0);
  assert.ok(snapshot.posts.every(post => post.status === 'published' && post.isDemo === true));
  assert.equal(snapshot.posts.some(post => post.id === 'private-draft' || post.id === 'private-real'), false);
  assert.equal(snapshot.settings.email, '');

  const html = await readFile(path.join(outDir, 'index.html'), 'utf8');
  assert.match(html, /INOUT_SITE_CONFIG/);
  assert.match(html, /noindex/);
  const resourceUrls = [...html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/g)].map(match => match[1]);
  assert.ok(resourceUrls.length >= 5);
  for (const resource of resourceUrls) {
    const url = new URL(resource, 'https://example.github.io/inandout/');
    assert.equal(url.origin, 'https://example.github.io', `Unexpected external resource: ${resource}`);
    assert.ok(url.pathname.startsWith('/inandout/'), `Resource escapes the Pages subpath: ${resource}`);
    assert.ok((await stat(path.join(outDir, decodeURIComponent(url.pathname.slice('/inandout/'.length))))).isFile(), resource);
  }

  await withRuntime({ mode: 'pages', basePath: '/inandout/' }, 'https://example.github.io/inandout/#/', async runtime => {
    const images = [...snapshot.categories.map(category => category.image), ...snapshot.posts.flatMap(post => post.gallery.map(image => image.src))];
    for (const image of images) {
      assert.match(image, /^\/assets\//, 'Snapshot must use bundled public images');
      const mapped = runtime.assetUrl(image);
      assert.ok(mapped.startsWith('/inandout/assets/'));
      assert.ok((await stat(path.join(outDir, mapped.slice('/inandout/'.length)))).isFile(), image);
    }
  });

  const privateContent = await readFile(path.join(projectRoot, '.local-data/content.json'), 'utf8');
  const privateCredential = await readFile(path.join(projectRoot, '.local-data/admin.json'), 'utf8');
  assert.ok(privateContent.includes(secret));
  assert.ok(privateCredential.includes(secret));
  await assert.rejects(buildPages({ projectRoot, outDir: path.join(projectRoot, '.local-data'), basePath: '/inandout/' }), /separate|private|protected/i);
  assert.equal(await readFile(path.join(projectRoot, '.local-data/content.json'), 'utf8'), privateContent);
  assert.equal(await readFile(path.join(projectRoot, '.local-data/admin.json'), 'utf8'), privateCredential);

  // Even a genuine-looking old build marker must never authorize deleting
  // a parent directory that contains the source and its saved local content.
  await writeFile(path.join(temporary, 'build-info.json'), JSON.stringify({ generator: 'inandout-pages' }));
  await assert.rejects(buildPages({ projectRoot, outDir: temporary, basePath: '/inandout/' }), /separate|private|protected|ancestor/i);
  assert.equal(await readFile(path.join(projectRoot, '.local-data/content.json'), 'utf8'), privateContent);
  assert.equal(await readFile(path.join(projectRoot, '.local-data/admin.json'), 'utf8'), privateCredential);
  assert.ok((await stat(path.join(projectRoot, 'data/seed.json'))).isFile());
});
