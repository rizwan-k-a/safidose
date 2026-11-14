# Gemini safety

`POST /api/explanations` is server-side only. It sends already-validated deterministic findings to Gemini for plain-language explanation. The response is required to be JSON, limited to existing finding IDs, and rejected if it cannot be validated.

Gemini cannot create findings, assign severity, create dose thresholds, declare safety, recommend treatment changes, or invent citations. If the key is absent, the request fails clearly and deterministic findings remain visible.
