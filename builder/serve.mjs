// The options on http://localhost:5180: npm run serve. Another port: PORT=5190 npm run serve.
// Not Python's own server: that one turns requests away when several test browsers load pages at once.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), port = +process.env.PORT || 5180, types = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', pdf: 'application/pdf' };
http.createServer((ask, answer) => {
  try { let file = path.join(root, decodeURIComponent(ask.url.split(/[?#]/)[0])); if (!file.startsWith(root)) throw 0; if (fs.statSync(file).isDirectory()) { if (!/\/([?#]|$)/.test(ask.url)) { answer.writeHead(301, { location: ask.url.replace(/([?#]|$)/, '/$1') }); return answer.end(); } file = path.join(file, 'index.html'); }
    const body = fs.readFileSync(file); answer.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }); answer.end(body); } catch { answer.writeHead(404); answer.end('not found'); }
}).listen(port, 'localhost', () => console.log(`http://localhost:${port}/`));
