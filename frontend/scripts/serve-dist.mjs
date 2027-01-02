// Serves a production build (dist/ride/browser, or the folder given) for the Playwright behaviour specs as the static
// host serves it (static-host.mjs), so every spec runs the app under the headers a rider gets (L2-131, L2-009 AC2).
// The redirect from plain http is the host's own (docs/deployment.md).
// Usage: node scripts/serve-dist.mjs [port] [folder]
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { staticHost } from './static-host.mjs';

const root = fileURLToPath(
  new URL(`../${(process.argv[3] ?? 'dist/ride/browser').replace(/\/?$/, '/')}`, import.meta.url),
);
const port = Number(process.argv[2] ?? 4300);

createServer(await staticHost(root)).listen(port, '127.0.0.1', () =>
  console.log(`Serving ${root} on http://127.0.0.1:${port}`),
);
