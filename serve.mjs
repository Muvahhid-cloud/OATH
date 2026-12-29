// Shows the site at http://localhost:3400
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const three = path.resolve(here, 'node_modules/three');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary' };

createServer((request, response) => {
  const url = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const [base, rest] = url.startsWith('/three/') ? [three, url.slice(7)] : [here, url === '/' ? 'index.html' : url.slice(1)];
  const file = path.resolve(base, rest);
  const type = types[path.extname(file)];
  if (!file.startsWith(base + path.sep) || !type || !statSync(file, { throwIfNoEntry: false })?.isFile()) return response.writeHead(404).end();
  response.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' });
  createReadStream(file).pipe(response);
}).listen(3400, 'localhost');
