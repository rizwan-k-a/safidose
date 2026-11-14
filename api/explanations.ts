import { requireMethod, sendJson, type VercelRequest, type VercelResponse } from './_lib/http.ts';
import { getEnv } from './_lib/env.ts';

type FindingInput = {
  id: string;
  left: string;
  right: string;
  status: string;
  severity?: string;
  evidence: string;
  explanation: string;
};

type ExplanationResponse = {
  summary: string;
  explanations: Array<{ findingId: string; text: string }>;
};

function isExplanationResponse(value: unknown, findingIds: Set<string>): value is ExplanationResponse {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.summary !== 'string' || !Array.isArray(candidate.explanations)) return false;
  return candidate.explanations.every((item) => {
    if (!item || typeof item !== 'object') return false;
    const explanation = item as Record<string, unknown>;
    return typeof explanation.findingId === 'string'
      && findingIds.has(explanation.findingId)
      && typeof explanation.text === 'string'
      && explanation.text.length <= 1200;
  });
}

export default async function explanations(request: VercelRequest, response: VercelResponse) {
  if (!requireMethod(request, response, 'POST')) return;
  const key = getEnv('GEMINI_API_KEY');
  if (!key) {
    sendJson(response, 503, { error: 'Gemini explanations are unavailable because GEMINI_API_KEY is not configured.' });
    return;
  }
  const body = request.body as { findings?: unknown } | undefined;
  if (!body || !Array.isArray(body.findings) || body.findings.length > 100) {
    sendJson(response, 400, { error: 'findings must be an array of validated assessment results.' });
    return;
  }
  const findings = body.findings as FindingInput[];
  if (findings.some((finding) => !finding || typeof finding.id !== 'string' || typeof finding.evidence !== 'string' || typeof finding.explanation !== 'string')) {
    sendJson(response, 400, { error: 'findings contain an invalid assessment record.' });
    return;
  }
  const findingIds = new Set(findings.map((finding) => finding.id));
  const model = getEnv('GEMINI_MODEL') || 'gemini-2.0-flash';
  const prompt = [
    'You explain deterministic prescription assessment results for a healthcare prototype.',
    'The supplied findings are authoritative. Never add interactions, severity, dose thresholds, diagnoses, or citations.',
    'Never say a combination is safe. Explain incomplete and demonstration findings as incomplete or illustrative.',
    'Return JSON only with this exact shape: {"summary":"string","explanations":[{"findingId":"existing id","text":"string"}]}.',
    'Keep the summary under 350 characters and each explanation under 1200 characters.',
    JSON.stringify({ findings }),
  ].join('\n');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const result = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
      }),
    });
    if (!result.ok) {
      sendJson(response, result.status === 429 ? 429 : 502, { error: 'Gemini did not return an explanation.' });
      return;
    }
    const payload = await result.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      sendJson(response, 502, { error: 'Gemini returned an empty explanation.' });
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      sendJson(response, 502, { error: 'Gemini returned an invalid structured explanation.' });
      return;
    }
    if (!isExplanationResponse(parsed, findingIds)) {
      sendJson(response, 502, { error: 'Gemini returned an unsafe or incomplete explanation.' });
      return;
    }
    sendJson(response, 200, { data: parsed, meta: { model } });
  } catch (error) {
    sendJson(response, 502, { error: error instanceof Error && error.name === 'AbortError' ? 'Gemini explanation timed out.' : 'Gemini explanation failed.' });
  } finally {
    clearTimeout(timeout);
  }
}
