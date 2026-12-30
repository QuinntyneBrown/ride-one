// Run only in the disposable Azure deployment checkout. Keep the local app self-contained.
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile, readdir, copyFile, unlink, stat } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const account = 'telorideonecourses';
const revision = 'ca26fefd8';
const origin = 'https://' + account + '.blob.core.windows.net';
const prefix = origin + '/courses/' + revision + '/';
const app = 'projects/ride';
const source = app + '/public/courses';
assert(
  process.env.RUNNER_TEMP && process.env.GITHUB_ACTIONS === 'true',
  'Requires a disposable Actions checkout',
);
const stage = join(process.env.RUNNER_TEMP, 'ride-courses');
const read = (path) => readFile(path, 'utf8');

if (process.argv[2] === 'publish') {
  const az = (args) =>
    execFileSync(
      'az',
      [
        'storage',
        'blob',
        ...args,
        '--account-name',
        account,
        '--auth-mode',
        'login',
        '--only-show-errors',
      ],
      { encoding: 'utf8' },
    );
  const remote = new Map(
    JSON.parse(
      az([
        'list',
        '--container-name',
        'courses',
        '--prefix',
        revision + '/',
        '--num-results',
        '*',
        '--query',
        '[].[name,properties.contentLength]',
        '-o',
        'json',
      ]),
    ),
  );
  const pending = stage + '-pending';
  await mkdir(pending);
  let count = 0;
  for (const name of await readdir(stage)) {
    const path = join(stage, name);
    const size = remote.get(revision + '/' + name);
    if (size !== undefined) {
      assert.equal(
        size,
        (await stat(path)).size,
        'Cannot replace ' + name + ' in a published revision',
      );
      continue;
    }
    await copyFile(path, join(pending, name));
    count++;
  }
  if (count)
    az([
      'upload-batch',
      '--source',
      pending,
      '--destination',
      'courses',
      '--destination-path',
      revision,
      '--overwrite',
      'false',
      '--content-cache-control',
      'public,max-age=31536000,immutable',
      '--no-progress',
      '-o',
      'none',
    ]);
  console.log('Published ' + count + ' scenery files.');
} else {
  await mkdir(stage);
  for (const name of await readdir(source)) {
    if (name.startsWith('ibiza.') || name.endsWith('.jpg')) continue;
    assert(/^[a-z0-9._-]+\.(webp|json|glb)$/i.test(name), name);
    await copyFile(join(source, name), join(stage, name));
    await unlink(join(source, name));
  }
  const index = app + '/src/index.html';
  const html = await read(index);
  assert(html.includes('</head>'));
  await writeFile(
    index,
    html.replace('</head>', '<meta name="course-assets" content="' + prefix + '"></head>'),
  );
  const host = app + '/public/staticwebapp.config.json';
  const config = JSON.parse(await read(host));
  for (const headers of [
    config.globalHeaders,
    ...config.routes.map((route) => route.headers).filter(Boolean),
  ]) {
    const key = 'Content-Security-Policy';
    if (headers[key])
      headers[key] = headers[key].replace(/(connect-src|img-src) 'self'/g, "$1 'self' " + origin);
  }
  await writeFile(host, JSON.stringify(config));
  const cache = app + '/ngsw-config.json';
  const worker = JSON.parse(await read(cache));
  worker.assetGroups.push({
    name: 'published-courses',
    installMode: 'lazy',
    updateMode: 'lazy',
    resources: { urls: [prefix + '**'] },
  });
  await writeFile(cache, JSON.stringify(worker));
}
