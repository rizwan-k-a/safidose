import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import health from './api/health.ts';
import search from './api/medicines/search.ts';
import detail from './api/medicines/[id].ts';
import analyse from './api/prescriptions/analyse.ts';
import sourceStatus from './api/sources/status.ts';
import explanations from './api/explanations.ts';
import type { VercelRequest, VercelResponse } from './api/_lib/http.ts';

const PORT = Number(process.env.PORT) || 8080;
const DIST_DIR = path.resolve(process.cwd(), 'dist');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

async function readBody(request: http.IncomingMessage) {
  let body = '';
  await new Promise<void>((resolve, reject) => {
    request.on('data', (chunk) => { body += String(chunk); });
    request.on('end', () => resolve());
    request.on('error', (error) => reject(error));
  });
  return body ? JSON.parse(body) : undefined;
}

function createResponse(response: http.ServerResponse): VercelResponse {
  const vercelResponse = {
    status(code: number) {
      response.statusCode = code;
      return vercelResponse;
    },
    setHeader(name: string, value: string) {
      response.setHeader(name, value);
      return vercelResponse;
    },
    json(body: unknown) {
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify(body));
      return vercelResponse;
    },
  };
  return vercelResponse;
}

const server = http.createServer(async (req, res) => {
  const [urlPath, queryString = ''] = (req.url ?? '/').split('?', 2);

  // 1. API Handling
  if (urlPath.startsWith('/api/')) {
    const query: Record<string, string> = {};
    for (const pair of queryString.split('&')) {
      if (!pair) continue;
      const [key, value = ''] = pair.split('=', 2);
      query[decodeURIComponent(key)] = decodeURIComponent(value);
    }

    const apiRequest = {
      method: req.method,
      query,
      body: undefined as unknown,
    } as VercelRequest;

    if (req.method === 'POST') {
      try {
        apiRequest.body = await readBody(req);
      } catch {
        createResponse(res).status(400).json({ error: 'Request body must be valid JSON.' });
        return;
      }
    }

    const apiResponse = createResponse(res);
    try {
      if (urlPath === '/api/health') health(apiRequest, apiResponse);
      else if (urlPath === '/api/medicines/search') search(apiRequest, apiResponse);
      else if (urlPath === '/api/medicines/' || urlPath.startsWith('/api/medicines/')) {
        apiRequest.query.id = decodeURIComponent(urlPath.slice('/api/medicines/'.length));
        detail(apiRequest, apiResponse);
      } else if (urlPath === '/api/prescriptions/analyse') analyse(apiRequest, apiResponse);
      else if (urlPath === '/api/sources/status') sourceStatus(apiRequest, apiResponse);
      else if (urlPath === '/api/explanations') void explanations(apiRequest, apiResponse);
      else createResponse(res).status(404).json({ error: 'Not found.' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Internal Server Error';
      createResponse(res).status(500).json({ error: message });
    }
    return;
  }

  // 2. Static Files Handling
  let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (fs.existsSync(filePath)) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
});

server.listen(PORT, () => {
  console.log(`Safidose production server listening on port ${PORT}`);
});

