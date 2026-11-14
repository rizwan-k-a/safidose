export type VercelRequest = {
  method?: string;
  query: Record<string, string | string[] | undefined>;
  body?: unknown;
};

export type VercelResponse = {
  status(code: number): VercelResponse;
  setHeader(name: string, value: string): VercelResponse;
  json(body: unknown): VercelResponse;
};

export function sendJson(response: VercelResponse, status: number, body: unknown) {
  response.status(status).setHeader('Content-Type', 'application/json').json(body);
}

export function requireMethod(request: VercelRequest, response: VercelResponse, method: string) {
  if (request.method === method) return true;
  sendJson(response, 405, { error: 'Method not allowed.' });
  return false;
}

export function getQueryParam(request: VercelRequest, name: string, maxLength: number) {
  const value = request.query[name];
  if (Array.isArray(value)) return null;
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length > maxLength ? null : trimmed;
}
