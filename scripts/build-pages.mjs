import { readFile, writeFile, mkdir, copyFile, readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP_FILES = ['app.js', 'site-runtime.js', 'styles.css', 'motion.css', 'robots.txt'];
const ASSETS = [
  'kitchen.jpg', 'bathroom.jpg', 'living.jpg', 'exterior.jpg', 'outdoor.jpg', 'detail.jpg',
  'logo-horizontal.png', 'logo.png', 'favicon.svg', 'fonts.css', 'dm-sans.woff2',
  'instrument-serif.woff2', 'instrument-serif-italic.woff2', 'DM-Sans-LICENSE.txt',
  'Instrument-Serif-LICENSE.txt', 'credits.json',
];
const MANIFEST = 'build-info.json';
const pick = (value, keys) => Object.fromEntries(keys.filter(key => value[key] !== undefined).map(key => [key, value[key]]));

export function normalizeBasePath(value = '/inandout/') {
  const base = `/${String(value).replace(/^\/+|\/+$/g, '')}/`.replace(/^\/\/$/, '/');
  if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(base)) throw new Error('The Pages base must be a simple repository path, for example /inandout/.');
  return base;
}

function publicImage(src) {
  if (typeof src !== 'string' || !src.startsWith('/assets/') || !ASSETS.includes(src.slice('/assets/'.length))) {
    throw new Error('Pages preview images must use the approved /assets/ files. Private uploads are never published.');
  }
  return src;
}

export function publicSnapshot(seed) {
  if (!Array.isArray(seed.categories) || !Array.isArray(seed.posts) || !seed.settings) throw new Error('Invalid preview seed.');
  return {
    categories: seed.categories.map(category => ({
      ...pick(category, ['id', 'title', 'shortTitle', 'description', 'icon', 'group']),
      image: publicImage(category.image),
      tasks: (category.tasks || []).map(task => pick(task, ['id', 'title'])),
    })),
    posts: seed.posts.filter(post => post.status === 'published' && post.isDemo === true).map(post => ({
      ...pick(post, ['id', 'slug', 'title', 'excerpt', 'body', 'categoryIds', 'taskIds', 'coverId', 'status', 'publishedAt', 'featured', 'isDemo']),
      gallery: (post.gallery || []).map(photo => ({ ...pick(photo, ['id', 'alt', 'caption']), src: publicImage(photo.src) })),
    })),
    settings: pick(seed.settings, ['companyName', 'companySubtitle', 'tagline', 'email', 'phone', 'serviceArea', 'about']),
  };
}

export async function buildPages({ projectRoot = ROOT, outDir, basePath = '/inandout/' } = {}) {
  projectRoot = path.resolve(projectRoot);
  const output = path.resolve(projectRoot, outDir || 'docs');
  const relative = path.relative(projectRoot, output);
  const sourceFromOutput = path.relative(output, projectRoot);
  const outputContainsSource = sourceFromOutput === '' || (!sourceFromOutput.startsWith(`..${path.sep}`) && sourceFromOutput !== '..' && !path.isAbsolute(sourceFromOutput));
  const protectedDirectories = ['public', 'data', '.local-data', '.git', 'scripts', 'test', 'node_modules'];
  if (outputContainsSource || protectedDirectories.some(dir => relative === dir || relative.startsWith(`${dir}${path.sep}`))) {
    throw new Error('The Pages output must be separate from source and private data.');
  }
  const base = normalizeBasePath(basePath);
  const source = path.join(projectRoot, 'public');
  const snapshot = publicSnapshot(JSON.parse(await readFile(path.join(projectRoot, 'data', 'seed.json'), 'utf8')));
  let html = await readFile(path.join(source, 'index.html'), 'utf8');
  html = html.replace(/((?:src|href)=['"])\/(?!\/)/g, `$1${base}`);
  const config = `<script>window.INOUT_SITE_CONFIG=${JSON.stringify({ mode: 'pages', basePath: base })};</script>`;
  if (!html.includes('<script type="module"')) throw new Error('Missing website entry module.');
  html = html.replace('<script type="module"', `${config}\n  <script type="module"`);

  // Validate every source before touching a previously generated output.
  for (const file of [...APP_FILES, ...ASSETS.map(name => `assets/${name}`)]) {
    if (!(await stat(path.join(source, file))).isFile()) throw new Error(`Missing public asset: ${file}`);
  }
  let existing = [];
  try { existing = await readdir(output); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (existing.length) {
    let previous;
    try { previous = JSON.parse(await readFile(path.join(output, MANIFEST), 'utf8')); } catch { /* Refuse to replace an unrelated directory. */ }
    if (previous?.generator !== 'inandout-pages') throw new Error('Refusing to replace a non-generated output directory. Choose an empty directory.');
    await rm(output, { recursive: true, force: true });
  }
  await mkdir(path.join(output, 'assets'), { recursive: true });
  for (const file of APP_FILES) await copyFile(path.join(source, file), path.join(output, file));
  for (const name of ASSETS) await copyFile(path.join(source, 'assets', name), path.join(output, 'assets', name));
  await writeFile(path.join(output, 'index.html'), html);
  await writeFile(path.join(output, 'content.json'), `${JSON.stringify(snapshot, null, 2)}\n`);
  await writeFile(path.join(output, '.nojekyll'), '');
  const files = [...APP_FILES, ...ASSETS.map(name => `assets/${name}`), 'index.html', 'content.json', '.nojekyll', MANIFEST].sort();
  await writeFile(path.join(output, MANIFEST), `${JSON.stringify({ generator: 'inandout-pages', version: '1.2.0', basePath: base, files }, null, 2)}\n`);
  return { outDir: output, basePath: base, files, categories: snapshot.categories.length, posts: snapshot.posts.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const value = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
  const result = await buildPages({ outDir: value('--out'), basePath: value('--base') || '/inandout/' });
  console.log(`Pages preview built in ${result.outDir}: ${result.categories} service categories, ${result.posts} sample stories.`);
}
