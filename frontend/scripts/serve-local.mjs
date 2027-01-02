// Serves https://ride.local on this Windows computer, from the files of the last local deploy. Installed beside
// static-host.mjs, tls and wwwroot by deploy-local.ps1. Tutti's gateway has 127.0.0.1 and Quinntyne Run 127.0.0.2, so
// this listens on 127.0.0.3, which is also only this computer.
import http from 'node:http';
import https from 'node:https';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { staticHost } from './static-host.mjs';

const ADDRESS = '127.0.0.3';
const read = (name) => readFileSync(new URL(name, import.meta.url));
const answer = await staticHost(fileURLToPath(new URL('./wwwroot/', import.meta.url)));

https
  .createServer(
    { cert: read('./tls/ride.local.pem'), key: read('./tls/ride.local-key.pem') },
    (req, res) => {
      if (!/^ride\.local(:443)?$/i.test(req.headers.host ?? ''))
        return void res.writeHead(421).end();
      if (req.method !== 'GET' && req.method !== 'HEAD')
        return void res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      // A malformed address must not stop the server.
      answer(req, res).catch(() => (res.headersSent ? res.destroy() : res.writeHead(400).end()));
    },
  )
  .listen(443, ADDRESS);

http
  .createServer((req, res) =>
    res.writeHead(308, { Location: `https://ride.local${req.url}` }).end(),
  )
  .listen(80, ADDRESS);
