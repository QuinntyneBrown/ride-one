// Run from frontend. Behaviour specs build and serve their own production and development bundles.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const cwd = fileURLToPath(new URL('../../', import.meta.url));
for (const args of [
  ['run', 'format:check'],
  ['run', 'lint'],
  ['test'],
  ['run', 'build'],
  ['run', 'e2e', '--', '--workers=3'],
]) {
  const result = spawnSync('npm', args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
