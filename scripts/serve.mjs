import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';

const root = new URL('../dist/', import.meta.url);
const port = Number(process.env.LEARNCARDS_PORT ?? 4173);
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

function finish(request, response, status, type, body) {
  response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  response.end(request.method === 'HEAD' ? undefined : body);
}

createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    finish(request, response, 405, 'text/plain', 'Method not allowed');
    return;
  }

  const pathname = new URL(request.url, 'http://localhost').pathname;
  const path = pathname === '/' ? 'index.html' : pathname.slice(1);
  const type = contentTypes[extname(path)];
  if (!type || !/^(?:(?:icons|fonts)\/)?[a-z0-9-]+\.[a-z0-9]+$/i.test(path)) {
    finish(request, response, 404, 'text/plain', 'Not found');
    return;
  }

  try {
    const body = await readFile(new URL(path, root));
    finish(request, response, 200, type, body);
  } catch (error) {
    const missing = error.code === 'ENOENT';
    finish(request, response, missing ? 404 : 500, 'text/plain', missing ? 'Not found' : 'Server error');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`LearnCards → http://localhost:${port}`);
});
