import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, cp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { isApprovedAppUrl, isApprovedPagesUrl } from '../scripts/pages-url-validation.mjs';

const root = resolve(import.meta.dirname, '..');
test('Pages deployment targets the canonical production project', async () => {
  const packageJson = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  assert.match(packageJson.scripts['deploy:pages'], /--project-name\s+tamalab-hub\b/);
  assert.match(packageJson.scripts['deploy:pages'], /--branch\s+main\b/);
});

test('migrationNoticeUrlValidationAcceptsCurrentPagesAliases', async () => {
  const mapping = JSON.parse(await readFile(join(root, 'docs/cloudflare-url-mapping.json'), 'utf8'));
  const sites = [mapping.hub, ...mapping.apps];

  for (const site of sites) assert.equal(isApprovedPagesUrl(site.newUrl), true, site.newUrl);
  assert.equal(isApprovedPagesUrl('https://tamalab-hub.pages.dev/'), true);
  assert.equal(isApprovedPagesUrl('https://tamalab.hub-6r8.pages.dev/'), true);
  assert.equal(isApprovedPagesUrl('http://tamalab.hub.pages.dev/'), false);
  assert.equal(isApprovedPagesUrl('https://tamalab.hub.pages.dev.evil.example/'), false);
  assert.equal(isApprovedAppUrl('/quiz-rush-sansu/'), true);
  assert.equal(isApprovedAppUrl('//evil.example/'), false);
  assert.equal(isApprovedAppUrl('/../secret/'), false);
});

test('Hub build contains all catalog images and pages, without repository files', async () => {
  const result = spawnSync(process.execPath, ['scripts/build-pages.mjs'], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const output = join(root, '.pages-dist');
  const files = await readdir(output);
  for (const file of ['index.html', 'main.js', 'catalog-audience.js', 'catalog-sort.js', 'hub-copy.js', 'style.css', 'apps.json', 'privacy-quiz-boost.html', '404.html', 'robots.txt', 'sitemap.xml', 'llms.txt']) {
    assert.ok(files.includes(file), file);
  }
  for (const name of ['.git', '.env', '.vercel', 'docs', 'tests', 'node_modules']) assert.ok(!files.includes(name), name);
  const catalog = JSON.parse(await readFile(join(output, 'apps.json'), 'utf8'));
  assert.equal(catalog.apps.length, 15);
  for (const file of ['index.html', 'lp.css', 'lp.js', 'ogp.jpg', 'img/hero-town-1280.webp', 'img/icon-512.png']) {
    await readFile(join(output, 'quiz-rush-sansu', file));
  }
  const quizRush = catalog.apps.find(app => app.id === 'quiz-rush-sansu');
  assert.equal(quizRush?.url, '/quiz-rush-sansu/');
  assert.equal(quizRush?.platform, 'android');
  assert.equal(catalog.apps.filter(app => app.status === 'development').length, 3);
  const vegenetica = catalog.apps.find(app => app.id === 'vegenetica');
  assert.equal(vegenetica?.status, 'published');
  assert.equal(vegenetica?.url, 'https://tamalab.vegenetica.pages.dev/');
  assert.equal(vegenetica?.image, 'img/thumbnails/gameplay/vegenetica.png');
  assert.deepEqual([vegenetica?.imageWidth, vegenetica?.imageHeight], [1200, 800]);
  const shatepon = catalog.apps.find(app => app.id === 'shatepon');
  assert.equal(shatepon?.status, 'published');
  assert.equal(shatepon?.url, 'https://tamalab.shatepon.pages.dev/');
  assert.deepEqual([shatepon?.imageWidth, shatepon?.imageHeight], [1200, 800]);
  const triad = catalog.apps.find(app => app.id === 'triad-io');
  assert.equal(triad?.status, 'published');
  assert.equal(triad?.url, 'https://tamalab.triad-io.pages.dev/');
  assert.equal(triad?.image, 'img/thumbnails/gameplay/triad-io.webp');
  assert.deepEqual([triad?.imageWidth, triad?.imageHeight], [1200, 800]);
  for (const app of catalog.apps) {
    if (app.status === 'development') assert.equal(app.url, undefined, app.id);
    else assert.equal(isApprovedAppUrl(app.url), true, app.url);
  }
  for (const app of catalog.apps) await readFile(join(output, app.image));
  for (const app of catalog.apps.filter(entry => entry.video)) {
    for (const path of [app.video.poster, ...app.video.loop.map(source => source.src), app.video.full.src]) await readFile(join(output, path));
  }
});

test('packager excludes secrets and rejects paths outside the project', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'pages-build-'));
  try {
    await mkdir(join(fixture, 'scripts'));
    await cp(join(root, 'scripts/build-pages.mjs'), join(fixture, 'scripts/build-pages.mjs'));
    await mkdir(join(fixture, 'public'));
    await writeFile(join(fixture, 'public/index.html'), '<h1>Fixture</h1>');
    await writeFile(join(fixture, 'public/apps.json'), JSON.stringify({ apps: [] }));
    await writeFile(join(fixture, 'public/.env'), 'SECRET=never-publish');
    await writeFile(join(fixture, 'pages-assets.json'), JSON.stringify({ entries: [{ from: 'public', to: '.' }] }));
    const run = () => spawnSync(process.execPath, ['scripts/build-pages.mjs'], { cwd: fixture, encoding: 'utf8' });
    assert.equal(run().status, 0);
    assert.ok(!(await readdir(join(fixture, '.pages-dist'))).includes('.env'));
    await writeFile(join(fixture, 'pages-assets.json'), JSON.stringify({ entries: [{ from: '../outside', to: '.' }] }));
    const rejected = run();
    assert.notEqual(rejected.status, 0);
    assert.match(rejected.stderr, /outside|unsafe/i);
  } finally { await rm(fixture, { recursive: true, force: true }); }
});
