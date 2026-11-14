import type { Interaction, Medicine } from '../types';

type ApiEnvelope<T> = { data: T; meta?: { mode?: string; coverage?: string; query?: string } };
type ApiError = { error?: string };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...init?.headers },
  });
  const payload = await response.json().catch(() => null) as T | ApiError | null;
  if (!response.ok) {
    throw new Error(payload && typeof payload === 'object' && 'error' in payload && payload.error ? payload.error : 'The Safidose API request failed.');
  }
  return payload as T;
}

export async function searchMedicinesApi(query: string) {
  return request<ApiEnvelope<Medicine[]>>(`/api/medicines/search?q=${encodeURIComponent(query)}`);
}

export async function getMedicineApi(id: string) {
  return request<ApiEnvelope<Medicine>>(`/api/medicines/${encodeURIComponent(id)}`);
}

export async function analysePrescriptionApi(medicineIds: string[]) {
  return request<ApiEnvelope<Interaction[]>>('/api/prescriptions/analyse', {
    method: 'POST',
    body: JSON.stringify({ medicineIds }),
  });
}

export async function getSourceStatusApi() {
  return request<{ data: Record<string, { status: string; role?: string; message?: string }> }>('/api/sources/status');
}

export async function getGeminiExplanationApi(findings: Array<Pick<Interaction, 'id' | 'evidence' | 'explanation' | 'status' | 'severity'> & { left: Medicine; right: Medicine }>) {
  return request<ApiEnvelope<{ summary: string; explanations: Array<{ findingId: string; text: string }> }>>('/api/explanations', {
    method: 'POST',
    body: JSON.stringify({
      findings: findings.map((finding) => ({
        id: finding.id,
        left: finding.left.genericName,
        right: finding.right.genericName,
        status: finding.status,
        severity: finding.severity,
        evidence: finding.evidence,
        explanation: finding.explanation,
      })),
    }),
  });
}

