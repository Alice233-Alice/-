import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = fileURLToPath(new URL('../', import.meta.url));
const distRoot = path.join(workspaceRoot, 'dist');
const port = Number(process.env.FRONTEND_PORT ?? 5502);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('FRONTEND_PORT 必须是有效端口');

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

// 只负责读取 dist；代码更新仍由编写模板的 6621 监听服务推送。
const server = createServer(async (request, response) => {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');

  if (request.method === 'OPTIONS') {
    response.writeHead(204).end();
    return;
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD, OPTIONS');
    response.writeHead(405).end();
    return;
  }

  let filePath;
  try {
    const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    if (!pathname.startsWith('/dist/') || pathname.includes('\0')) {
      response.writeHead(404).end();
      return;
    }
    filePath = path.resolve(workspaceRoot, '.' + pathname);
    const relativePath = path.relative(distRoot, filePath);
    if (relativePath === '..' || relativePath.startsWith('..' + path.sep) || path.isAbsolute(relativePath)) {
      response.writeHead(404).end();
      return;
    }
  } catch {
    response.writeHead(400).end();
    return;
  }

  try {
    const info = await stat(filePath);
    if (!info.isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.setHeader(
      'Content-Type',
      contentTypes[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream',
    );
    response.setHeader('Content-Length', info.size);
    if (request.method === 'HEAD') {
      response.writeHead(200).end();
      return;
    }
    const stream = createReadStream(filePath);
    stream.on('error', () => {
      if (response.headersSent) response.destroy();
      else response.writeHead(500).end();
    });
    response.on('close', () => stream.destroy());
    stream.pipe(response);
  } catch {
    response.writeHead(404).end();
  }
});

server.on('error', error => {
  console.error(`[本地前端] ${error.code === 'EADDRINUSE' ? '端口已占用，请先停止同端口的预览服务' : error.message}`);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.info(`[本地前端] http://127.0.0.1:${server.address().port}/dist/`);
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close());
