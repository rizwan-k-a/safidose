import { getCatalogMedicine } from '../_lib/catalog.ts';
import { getQueryParam, requireMethod, sendJson, type VercelRequest, type VercelResponse } from '../_lib/http.ts';

export default function medicine(request: VercelRequest, response: VercelResponse) {
  if (!requireMethod(request, response, 'GET')) return;
  const id = getQueryParam(request, 'id', 80) || (typeof request.query.id === 'string' ? request.query.id : '');
  const result = getCatalogMedicine(id);
  if (!result) {
    sendJson(response, 404, { error: 'Medicine not found.' });
    return;
  }
  sendJson(response, 200, { data: result, meta: { source: 'Indian Medicine Dataset' } });
}
