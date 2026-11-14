// server.ts
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

// api/_lib/http.ts
function sendJson(response, status2, body) {
  response.status(status2).setHeader("Content-Type", "application/json").json(body);
}
function requireMethod(request, response, method) {
  if (request.method === method) return true;
  sendJson(response, 405, { error: "Method not allowed." });
  return false;
}
function getQueryParam(request, name, maxLength) {
  const value = request.query[name];
  if (Array.isArray(value)) return null;
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return trimmed.length > maxLength ? null : trimmed;
}

// api/health.ts
function health(_request, response) {
  sendJson(response, 200, {
    ok: true,
    service: "safidose",
    mode: "demo"
  });
}

// api/_lib/catalog.ts
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// src/data/medicines.ts
var demoProvenance = {
  sourceName: "Safidose demonstration dataset",
  sourceRecord: null,
  sourceUrl: null,
  retrievedAt: null,
  verificationStatus: "demo",
  notes: "Synthetic demonstration metadata. Not externally verified and not suitable for clinical decisions."
};
var medicine = (id, genericName, brands, ingredient, category) => ({
  id,
  displayName: genericName,
  genericName,
  brands,
  ingredients: [ingredient],
  synonyms: [],
  rxNormId: null,
  umlsId: null,
  dosageForm: null,
  strength: null,
  provenance: demoProvenance,
  category
});
var medicines = [
  medicine("warfarin", "Warfarin", ["Coumadin", "Jantoven"], "Warfarin sodium", "Anticoagulant"),
  medicine("aspirin", "Aspirin", ["Bayer", "Ecosprin"], "Acetylsalicylic acid", "Antiplatelet"),
  medicine("ibuprofen", "Ibuprofen", ["Advil", "Brufen"], "Ibuprofen", "NSAID"),
  medicine("metformin", "Metformin", ["Glucophage", "Metlong"], "Metformin hydrochloride", "Antidiabetic"),
  medicine("lisinopril", "Lisinopril", ["Prinivil", "Zestril"], "Lisinopril", "ACE inhibitor"),
  medicine("amlodipine", "Amlodipine", ["Norvasc", "Amlong"], "Amlodipine besylate", "Calcium channel blocker"),
  medicine("simvastatin", "Simvastatin", ["Zocor", "Simvotin"], "Simvastatin", "Statin"),
  medicine("amoxicillin", "Amoxicillin", ["Amoxil", "Mox"], "Amoxicillin", "Antibiotic"),
  medicine("azithromycin", "Azithromycin", ["Zithromax", "Azithral"], "Azithromycin", "Antibiotic"),
  medicine("omeprazole", "Omeprazole", ["Prilosec", "Omez"], "Omeprazole", "Proton pump inhibitor"),
  medicine("sertraline", "Sertraline", ["Zoloft", "Serta"], "Sertraline hydrochloride", "SSRI"),
  medicine("cetirizine", "Cetirizine", ["Zyrtec", "Okacet"], "Cetirizine hydrochloride", "Antihistamine"),
  medicine("paracetamol", "Paracetamol", ["Dolo", "Crocin", "Calpol"], "Paracetamol", "Pain and fever"),
  medicine("naproxen", "Naproxen", ["Naprosyn"], "Naproxen", "NSAID"),
  medicine("diclofenac", "Diclofenac", ["Voveran"], "Diclofenac sodium", "NSAID"),
  medicine("tramadol", "Tramadol", ["Ultram"], "Tramadol hydrochloride", "Analgesic"),
  medicine("clavulanate-amoxicillin", "Amoxicillin and clavulanate", ["Augmentin"], "Amoxicillin; clavulanic acid", "Antibiotic"),
  medicine("cefixime", "Cefixime", ["Taxim-O"], "Cefixime", "Antibiotic"),
  medicine("doxycycline", "Doxycycline", ["Doxy-1"], "Doxycycline hyclate", "Antibiotic"),
  medicine("ciprofloxacin", "Ciprofloxacin", ["Cifran"], "Ciprofloxacin hydrochloride", "Antibiotic"),
  medicine("metronidazole", "Metronidazole", ["Flagyl"], "Metronidazole", "Antibiotic"),
  medicine("glimepiride", "Glimepiride", ["Amaryl"], "Glimepiride", "Antidiabetic"),
  medicine("sitagliptin", "Sitagliptin", ["Januvia"], "Sitagliptin phosphate", "Antidiabetic"),
  medicine("empagliflozin", "Empagliflozin", ["Jardiance"], "Empagliflozin", "Antidiabetic"),
  medicine("insulin-glargine", "Insulin glargine", ["Lantus"], "Insulin glargine", "Antidiabetic"),
  medicine("losartan", "Losartan", ["Losar"], "Losartan potassium", "ARB"),
  medicine("telmisartan", "Telmisartan", ["Telma"], "Telmisartan", "ARB"),
  medicine("valsartan", "Valsartan", ["Valzaar"], "Valsartan potassium", "ARB"),
  medicine("atenolol", "Atenolol", ["Tenormin"], "Atenolol", "Beta blocker"),
  medicine("metoprolol", "Metoprolol", ["Metolar"], "Metoprolol succinate", "Beta blocker"),
  medicine("hydrochlorothiazide", "Hydrochlorothiazide", ["Aquazide"], "Hydrochlorothiazide", "Diuretic"),
  medicine("furosemide", "Furosemide", ["Lasix"], "Furosemide", "Diuretic"),
  medicine("atorvastatin", "Atorvastatin", ["Atorva"], "Atorvastatin calcium", "Statin"),
  medicine("rosuvastatin", "Rosuvastatin", ["Rosuvas"], "Rosuvastatin calcium", "Statin"),
  medicine("clopidogrel", "Clopidogrel", ["Plavix"], "Clopidogrel bisulfate", "Antiplatelet"),
  medicine("apixaban", "Apixaban", ["Eliquis"], "Apixaban", "Anticoagulant"),
  medicine("rivaroxaban", "Rivaroxaban", ["Xarelto"], "Rivaroxaban", "Anticoagulant"),
  medicine("pantoprazole", "Pantoprazole", ["Pantocid"], "Pantoprazole sodium", "Proton pump inhibitor"),
  medicine("esomeprazole", "Esomeprazole", ["Nexium"], "Esomeprazole magnesium", "Proton pump inhibitor"),
  medicine("famotidine", "Famotidine", ["Famocid"], "Famotidine", "H2 blocker"),
  medicine("domperidone", "Domperidone", ["Domstal"], "Domperidone", "Gastrointestinal"),
  medicine("ondansetron", "Ondansetron", ["Emeset"], "Ondansetron hydrochloride", "Antiemetic"),
  medicine("levocetirizine", "Levocetirizine", ["Levocet"], "Levocetirizine dihydrochloride", "Antihistamine"),
  medicine("fexofenadine", "Fexofenadine", ["Allegra"], "Fexofenadine hydrochloride", "Antihistamine"),
  medicine("montelukast", "Montelukast", ["Montair"], "Montelukast sodium", "Respiratory"),
  medicine("salbutamol", "Salbutamol", ["Asthalin"], "Salbutamol sulfate", "Respiratory"),
  medicine("budesonide", "Budesonide", ["Budecort"], "Budesonide", "Respiratory"),
  medicine("levothyroxine", "Levothyroxine", ["Thyronorm"], "Levothyroxine sodium", "Thyroid"),
  medicine("carbamazepine", "Carbamazepine", ["Tegretol"], "Carbamazepine", "Neurological"),
  medicine("gabapentin", "Gabapentin", ["Neurontin"], "Gabapentin", "Neurological"),
  medicine("pregabalin", "Pregabalin", ["Lyrica"], "Pregabalin", "Neurological"),
  medicine("fluoxetine", "Fluoxetine", ["Prozac"], "Fluoxetine hydrochloride", "SSRI"),
  medicine("escitalopram", "Escitalopram", ["Nexito"], "Escitalopram oxalate", "SSRI"),
  medicine("clonazepam", "Clonazepam", ["Clonotril"], "Clonazepam", "Anxiolytic"),
  medicine("vitamin-d3", "Cholecalciferol", ["Uprise-D3"], "Cholecalciferol", "Supplement")
];
var pairKey = (a, b) => [a, b].sort().join(":");
var interactionRecords = {
  [pairKey("warfarin", "aspirin")]: {
    severity: "major",
    status: "demonstration",
    evidence: "Illustrative demonstration finding: this pair is included to show how a higher-concern result is displayed.",
    explanation: "This is synthetic application data, not a clinically verified interaction finding.",
    provenance: demoProvenance
  },
  [pairKey("warfarin", "ibuprofen")]: {
    severity: "major",
    status: "demonstration",
    evidence: "Illustrative demonstration finding: this pair is included to show how a higher-concern result is displayed.",
    explanation: "This is synthetic application data, not a clinically verified interaction finding.",
    provenance: demoProvenance
  },
  [pairKey("lisinopril", "ibuprofen")]: {
    severity: "moderate",
    status: "demonstration",
    evidence: "Illustrative demonstration finding: this pair is included to show how a moderate result is displayed.",
    explanation: "This is synthetic application data, not a clinically verified interaction finding.",
    provenance: demoProvenance
  }
};

// api/_lib/catalog.ts
var medicineCache;
var interactionCache;
function readJson(relativePath) {
  return JSON.parse(readFileSync(resolve(process.cwd(), relativePath), "utf8"));
}
function toMedicine(record) {
  return {
    id: record.id,
    displayName: record.brandName,
    genericName: record.genericName ?? record.brandName,
    brands: [record.brandName],
    ingredients: record.ingredients,
    synonyms: [],
    rxNormId: null,
    umlsId: null,
    dosageForm: record.dosageForm,
    strength: null,
    provenance: {
      sourceName: record.source,
      sourceRecord: record.sourceRecordId,
      sourceUrl: record.sourceUrl,
      retrievedAt: record.retrievalDate,
      verificationStatus: "unverified",
      notes: `${record.licence}; ${record.productStatus}; source version ${record.sourceVersion}.`
    },
    category: record.dosageForm ?? "Medicine product"
  };
}
function getCatalogMedicines() {
  medicineCache ??= readJson("data/processed/medicines.json").map(toMedicine);
  return medicineCache;
}
function getCatalogMedicine(id) {
  return getCatalogMedicines().find((medicine3) => medicine3.id === id) || medicines.find((medicine3) => medicine3.id === id);
}
function searchCatalog(query) {
  const normalized = query.trim().toLowerCase();
  const results = getCatalogMedicines().filter((medicine3) => !normalized || [medicine3.displayName, medicine3.genericName, ...medicine3.brands, ...medicine3.ingredients, ...medicine3.synonyms].some((value) => value.toLowerCase().includes(normalized)));
  return results.slice(0, 50);
}
function normalizedName(value) {
  return value.toLowerCase().replace(/\([^)]*\)/g, "").replace(/\b(tablets?|capsules?|injections?|syrups?|mg|ml|mcg|iu|ip|usp)\b/g, "").replace(/[^a-z0-9]+/g, "");
}
function interactionFor(left, right) {
  interactionCache ??= readJson("data/processed/interaction-records.json");
  const leftNames = [left.genericName, ...left.ingredients].map(normalizedName);
  const rightNames = [right.genericName, ...right.ingredients].map(normalizedName);
  const record = interactionCache.find((candidate) => {
    const a = normalizedName(candidate.drugA);
    const b = normalizedName(candidate.drugB);
    return leftNames.includes(a) && rightNames.includes(b) || leftNames.includes(b) && rightNames.includes(a);
  });
  if (!record) {
    return {
      status: "no-match",
      evidence: "No matching DDInter record was found for this pair in the imported reference dataset.",
      explanation: "No match is not a declaration of safety. Coverage, identity normalization, and source limitations remain relevant.",
      provenance: {
        sourceName: "DDInter 2.0",
        sourceRecord: null,
        sourceUrl: "https://ddinter2.scbdd.com/download/",
        retrievedAt: null,
        verificationStatus: "unverified",
        notes: "The imported DDInter files expose drug names and levels; absence of a match is not proof of safety."
      }
    };
  }
  return {
    severity: record.severity?.toLowerCase() === "major" ? "major" : record.severity?.toLowerCase() === "moderate" ? "moderate" : "minor",
    status: "evidence-backed",
    evidence: record.description ?? "DDInter reports an ungraded (Unknown) interaction level for this pair.",
    explanation: "This source-backed finding requires professional review. Safidose does not recommend starting, stopping, or changing treatment.",
    provenance: {
      sourceName: "DDInter 2.0",
      sourceRecord: record.id,
      sourceUrl: record.sourceUrl,
      retrievedAt: record.retrievalDate,
      verificationStatus: "unverified",
      notes: `${record.sourceLicence}; source file ${record.sourceFile}.`
    }
  };
}
function analyseCatalogPairs(selected) {
  const findings = [];
  for (let leftIndex = 0; leftIndex < selected.length; leftIndex += 1) {
    for (let rightIndex = leftIndex + 1; rightIndex < selected.length; rightIndex += 1) {
      const left = selected[leftIndex];
      const right = selected[rightIndex];
      findings.push({ id: `${left.id}-${right.id}`, left, right, ...interactionFor(left, right) });
    }
  }
  return findings;
}

// api/medicines/search.ts
function search(request, response) {
  if (!requireMethod(request, response, "GET")) return;
  const query = getQueryParam(request, "q", 100);
  if (query === null) {
    sendJson(response, 400, { error: "The q query parameter must be a single value." });
    return;
  }
  sendJson(response, 200, {
    data: searchCatalog(query),
    meta: { mode: "imported", query, source: "Indian Medicine Dataset" }
  });
}

// api/medicines/[id].ts
function medicine2(request, response) {
  if (!requireMethod(request, response, "GET")) return;
  const id = getQueryParam(request, "id", 80) || (typeof request.query.id === "string" ? request.query.id : "");
  const result = getCatalogMedicine(id);
  if (!result) {
    sendJson(response, 404, { error: "Medicine not found." });
    return;
  }
  sendJson(response, 200, { data: result, meta: { source: "Indian Medicine Dataset" } });
}

// api/prescriptions/analyse.ts
function analyse(request, response) {
  if (!requireMethod(request, response, "POST")) return;
  const body = request.body;
  if (!body || typeof body !== "object") {
    sendJson(response, 400, { error: "Request body must be a JSON object." });
    return;
  }
  if (!Array.isArray(body.medicineIds) || body.medicineIds.length < 2 || body.medicineIds.some((id) => typeof id !== "string")) {
    sendJson(response, 400, { error: "medicineIds must contain at least two string IDs." });
    return;
  }
  if (body.medicineIds.length > 50 || body.medicineIds.some((id) => id.length > 80)) {
    sendJson(response, 400, { error: "medicineIds exceeds the supported input limit." });
    return;
  }
  const medicineIds = body.medicineIds;
  const selected = medicineIds.map((id) => getCatalogMedicine(id)).filter((medicine3) => medicine3 !== void 0);
  if (selected.length !== new Set(medicineIds).size) {
    sendJson(response, 400, { error: "One or more medicine IDs are not available." });
    return;
  }
  sendJson(response, 200, { data: analyseCatalogPairs(selected), meta: { mode: "imported", coverage: "DDInter 2.0; incomplete coverage is explicit" } });
}

// api/_lib/env.ts
function getEnv(name) {
  return globalThis.process?.env?.[name];
}

// api/sources/status.ts
function status(request, response) {
  if (!requireMethod(request, response, "GET")) return;
  sendJson(response, 200, {
    data: {
      indianMedicineDataset: { status: "imported", message: "Source-imported catalogue is available locally." },
      rxNorm: { status: "not-configured", role: "terminology mapping only" },
      umls: { status: getEnv("UMLS_API_KEY") ? "configured" : "not-configured", role: "terminology mapping only" },
      meilisearch: { status: getEnv("MEILI_HOST") ? "configured-not-verified" : "not-configured", role: "search acceleration; API fallback remains available" },
      gemini: { status: getEnv("GEMINI_API_KEY") ? "configured" : "not-configured", role: "explanation only", message: "Gemini may explain validated findings but never creates assessment records." },
      ddinter: { status: "imported", role: "interaction reference; incomplete coverage" }
    }
  });
}

// api/explanations.ts
function isExplanationResponse(value, findingIds) {
  if (!value || typeof value !== "object") return false;
  const candidate = value;
  if (typeof candidate.summary !== "string" || !Array.isArray(candidate.explanations)) return false;
  return candidate.explanations.every((item) => {
    if (!item || typeof item !== "object") return false;
    const explanation = item;
    return typeof explanation.findingId === "string" && findingIds.has(explanation.findingId) && typeof explanation.text === "string" && explanation.text.length <= 1200;
  });
}
async function explanations(request, response) {
  if (!requireMethod(request, response, "POST")) return;
  const key = getEnv("GEMINI_API_KEY");
  if (!key) {
    sendJson(response, 503, { error: "Gemini explanations are unavailable because GEMINI_API_KEY is not configured." });
    return;
  }
  const body = request.body;
  if (!body || !Array.isArray(body.findings) || body.findings.length > 100) {
    sendJson(response, 400, { error: "findings must be an array of validated assessment results." });
    return;
  }
  const findings = body.findings;
  if (findings.some((finding) => !finding || typeof finding.id !== "string" || typeof finding.evidence !== "string" || typeof finding.explanation !== "string")) {
    sendJson(response, 400, { error: "findings contain an invalid assessment record." });
    return;
  }
  const findingIds = new Set(findings.map((finding) => finding.id));
  const model = getEnv("GEMINI_MODEL") || "gemini-2.0-flash";
  const prompt = [
    "You explain deterministic prescription assessment results for a healthcare prototype.",
    "The supplied findings are authoritative. Never add interactions, severity, dose thresholds, diagnoses, or citations.",
    "Never say a combination is safe. Explain incomplete and demonstration findings as incomplete or illustrative.",
    'Return JSON only with this exact shape: {"summary":"string","explanations":[{"findingId":"existing id","text":"string"}]}.',
    "Keep the summary under 350 characters and each explanation under 1200 characters.",
    JSON.stringify({ findings })
  ].join("\n");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12e3);
  try {
    const result = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.1 }
      })
    });
    if (!result.ok) {
      sendJson(response, result.status === 429 ? 429 : 502, { error: "Gemini did not return an explanation." });
      return;
    }
    const payload = await result.json();
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      sendJson(response, 502, { error: "Gemini returned an empty explanation." });
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      sendJson(response, 502, { error: "Gemini returned an invalid structured explanation." });
      return;
    }
    if (!isExplanationResponse(parsed, findingIds)) {
      sendJson(response, 502, { error: "Gemini returned an unsafe or incomplete explanation." });
      return;
    }
    sendJson(response, 200, { data: parsed, meta: { model } });
  } catch (error) {
    sendJson(response, 502, { error: error instanceof Error && error.name === "AbortError" ? "Gemini explanation timed out." : "Gemini explanation failed." });
  } finally {
    clearTimeout(timeout);
  }
}

// server.ts
var PORT = Number(process.env.PORT) || 8080;
var DIST_DIR = path.resolve(process.cwd(), "dist");
var MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".otf": "font/otf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf"
};
async function readBody(request) {
  let body = "";
  await new Promise((resolve2, reject) => {
    request.on("data", (chunk) => {
      body += String(chunk);
    });
    request.on("end", () => resolve2());
    request.on("error", (error) => reject(error));
  });
  return body ? JSON.parse(body) : void 0;
}
function createResponse(response) {
  const vercelResponse = {
    status(code) {
      response.statusCode = code;
      return vercelResponse;
    },
    setHeader(name, value) {
      response.setHeader(name, value);
      return vercelResponse;
    },
    json(body) {
      response.setHeader("Content-Type", "application/json");
      response.end(JSON.stringify(body));
      return vercelResponse;
    }
  };
  return vercelResponse;
}
var server = http.createServer(async (req, res) => {
  const [urlPath, queryString = ""] = (req.url ?? "/").split("?", 2);
  if (urlPath.startsWith("/api/")) {
    const query = {};
    for (const pair of queryString.split("&")) {
      if (!pair) continue;
      const [key, value = ""] = pair.split("=", 2);
      query[decodeURIComponent(key)] = decodeURIComponent(value);
    }
    const apiRequest = {
      method: req.method,
      query,
      body: void 0
    };
    if (req.method === "POST") {
      try {
        apiRequest.body = await readBody(req);
      } catch {
        createResponse(res).status(400).json({ error: "Request body must be valid JSON." });
        return;
      }
    }
    const apiResponse = createResponse(res);
    try {
      if (urlPath === "/api/health") health(apiRequest, apiResponse);
      else if (urlPath === "/api/medicines/search") search(apiRequest, apiResponse);
      else if (urlPath === "/api/medicines/" || urlPath.startsWith("/api/medicines/")) {
        apiRequest.query.id = decodeURIComponent(urlPath.slice("/api/medicines/".length));
        medicine2(apiRequest, apiResponse);
      } else if (urlPath === "/api/prescriptions/analyse") analyse(apiRequest, apiResponse);
      else if (urlPath === "/api/sources/status") status(apiRequest, apiResponse);
      else if (urlPath === "/api/explanations") void explanations(apiRequest, apiResponse);
      else createResponse(res).status(404).json({ error: "Not found." });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Internal Server Error";
      createResponse(res).status(500).json({ error: message });
    }
    return;
  }
  let filePath = path.join(DIST_DIR, urlPath === "/" ? "index.html" : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, "index.html");
  }
  if (fs.existsSync(filePath)) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  }
});
server.listen(PORT, () => {
  console.log(`Safidose production server listening on port ${PORT}`);
});
