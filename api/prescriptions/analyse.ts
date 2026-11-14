import { analyseCatalogPairs, getCatalogMedicine } from '../_lib/catalog.ts';
import { requireMethod, sendJson, type VercelRequest, type VercelResponse } from '../_lib/http.ts';
import type { Medicine } from '../../src/types.ts';

export default function analyse(request: VercelRequest, response: VercelResponse) {
  if (!requireMethod(request, response, 'POST')) return;
  const body = request.body as { medicineIds?: unknown } | undefined;
  if (!body || typeof body !== 'object') {
    sendJson(response, 400, { error: 'Request body must be a JSON object.' });
    return;
  }
  if (!Array.isArray(body.medicineIds) || body.medicineIds.length < 2 || body.medicineIds.some((id) => typeof id !== 'string')) {
    sendJson(response, 400, { error: 'medicineIds must contain at least two string IDs.' });
    return;
  }
  if (body.medicineIds.length > 50 || body.medicineIds.some((id) => (id as string).length > 80)) {
    sendJson(response, 400, { error: 'medicineIds exceeds the supported input limit.' });
    return;
  }
  const medicineIds = body.medicineIds as string[];
  const selected = medicineIds.map((id) => getCatalogMedicine(id)).filter((medicine): medicine is Medicine => medicine !== undefined);
  if (selected.length !== new Set(medicineIds).size) {
    sendJson(response, 400, { error: 'One or more medicine IDs are not available.' });
    return;
  }
  sendJson(response, 200, { data: analyseCatalogPairs(selected), meta: { mode: 'imported', coverage: 'DDInter 2.0; incomplete coverage is explicit' } });
}
