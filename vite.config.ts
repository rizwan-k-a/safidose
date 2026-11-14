import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import health from './api/health.ts';
import search from './api/medicines/search.ts';
import detail from './api/medicines/[id].ts';
import analyse from './api/prescriptions/analyse.ts';
import sourceStatus from './api/sources/status.ts';
import explanations from './api/explanations.ts';
import type { VercelRequest, VercelResponse } from './api/_lib/http.ts';

async function readBody(request: { on: (event: string, listener: (...args: never[]) => void) => void }) {
  let body = '';
  await new Promise<void>((resolve, reject) => {
    request.on('data', (chunk: never) => { body += String(chunk); });
    request.on('end', () => resolve());
    request.on('error', (error: never) => reject(error));
  });
  return body ? JSON.parse(body) : undefined;
}

function createResponse(response: {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (body?: string) => void;
}): VercelResponse {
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
      response.end(JSON.stringify(body));
      return vercelResponse;
    },
  };
  return vercelResponse;
}

function apiMiddleware() {
  return async (
    request: { method?: string; url?: string; on: (event: string, listener: (...args: never[]) => void) => void },
    response: { statusCode: number; setHeader: (name: string, value: string) => void; end: (body?: string) => void },
    next: () => void,
  ) => {
    const [path, queryString = ''] = (request.url ?? '/').split('?', 2);
    if (!path.startsWith('/api/')) {
      next();
      return;
    }

    const query: Record<string, string> = {};
    for (const pair of queryString.split('&')) {
      if (!pair) continue;
      const [key, value = ''] = pair.split('=', 2);
      query[decodeURIComponent(key)] = decodeURIComponent(value);
    }
    const apiRequest = { method: request.method, query, body: undefined as unknown } as VercelRequest;
    if (request.method === 'POST') {
      try {
        apiRequest.body = await readBody(request);
      } catch {
        createResponse(response).status(400).json({ error: 'Request body must be valid JSON.' });
        return;
      }
    }
    const apiResponse = createResponse(response);
    if (path === '/api/health') health(apiRequest, apiResponse);
    else if (path === '/api/medicines/search') search(apiRequest, apiResponse);
    else if (path === '/api/medicines/' || path.startsWith('/api/medicines/')) {
      apiRequest.query.id = decodeURIComponent(path.slice('/api/medicines/'.length));
      detail(apiRequest, apiResponse);
    } else if (path === '/api/prescriptions/analyse') analyse(apiRequest, apiResponse);
    else if (path === '/api/sources/status') sourceStatus(apiRequest, apiResponse);
    else if (path === '/api/explanations') void explanations(apiRequest, apiResponse);
    else createResponse(response).status(404).json({ error: 'Not found.' });
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'safidose-local-api',
      configureServer(server) {
        server.middlewares.use(apiMiddleware() as never);
      },
      configurePreviewServer(server) {
        server.middlewares.use(apiMiddleware() as never);
      },
    },
  ],
  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname,
    },
  },
  /*
   * The API middleware is intentionally a Vite plugin rather than a separate
   * runtime so local development only needs Node and the project dependencies.
   */
  server: {
  },
});
