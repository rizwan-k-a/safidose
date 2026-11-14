import { sendJson, type VercelRequest, type VercelResponse } from './_lib/http.ts';

export default function health(_request: VercelRequest, response: VercelResponse) {
  sendJson(response, 200, {
    ok: true,
    service: 'safidose',
    mode: 'demo',
  });
}
