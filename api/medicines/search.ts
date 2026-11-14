import { searchCatalog } from '../_lib/catalog.ts';
import { getQueryParam, requireMethod, sendJson, type VercelRequest, type VercelResponse } from '../_lib/http.ts';

export default function search(request: VercelRequest, response: VercelResponse) {
  if (!requireMethod(request, response, 'GET')) return;
  const query = getQueryParam(request, 'q', 100);
  if (query === null) {
    sendJson(response, 400, { error: 'The q query parameter must be a single value.' });
    return;
  }
  sendJson(response, 200, {
    data: searchCatalog(query),
    meta: { mode: 'imported', query, source: 'Indian Medicine Dataset' },
  });
}
