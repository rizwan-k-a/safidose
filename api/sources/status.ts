import { requireMethod, sendJson, type VercelRequest, type VercelResponse } from '../_lib/http.ts';
import { getEnv } from '../_lib/env.ts';

export default function status(request: VercelRequest, response: VercelResponse) {
  if (!requireMethod(request, response, 'GET')) return;
  sendJson(response, 200, {
    data: {
      indianMedicineDataset: { status: 'imported', message: 'Source-imported catalogue is available locally.' },
      rxNorm: { status: 'not-configured', role: 'terminology mapping only' },
      umls: { status: getEnv('UMLS_API_KEY') ? 'configured' : 'not-configured', role: 'terminology mapping only' },
      meilisearch: { status: getEnv('MEILI_HOST') ? 'configured-not-verified' : 'not-configured', role: 'search acceleration; API fallback remains available' },
      gemini: { status: getEnv('GEMINI_API_KEY') ? 'configured' : 'not-configured', role: 'explanation only', message: 'Gemini may explain validated findings but never creates assessment records.' },
      ddinter: { status: 'imported', role: 'interaction reference; incomplete coverage' },
    },
  });
}
