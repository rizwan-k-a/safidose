import assert from 'node:assert/strict';
import test from 'node:test';
import health from '../api/health.ts';
import search from '../api/medicines/search.ts';
import detail from '../api/medicines/[id].ts';
import analyse from '../api/prescriptions/analyse.ts';

function responseMock() {
  const result = {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) { result.statusCode = code; return result; },
    setHeader() { return result; },
    json(body: unknown) { result.body = body; return result; },
  };
  return result;
}

test('health returns demo status without checking credentials', () => {
    const response = responseMock();
    health({ method: 'GET', query: {} } as never, response as never);
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body, { ok: true, service: 'safidose', mode: 'demo' });
});

test('search and detail handlers return expected records', () => {
    const searchResponse = responseMock();
    search({ method: 'GET', query: { q: 'Augmentin' } } as never, searchResponse as never);
    assert.equal(searchResponse.statusCode, 200);
    assert.equal((searchResponse.body as { data: { id: string }[] }).data[0].id, 'indian:1');

    const detailResponse = responseMock();
    detail({ method: 'GET', query: { id: 'indian:1' } } as never, detailResponse as never);
    assert.equal(detailResponse.statusCode, 200);

    const missingResponse = responseMock();
    detail({ method: 'GET', query: { id: 'missing' } } as never, missingResponse as never);
    assert.equal(missingResponse.statusCode, 404);
});

test('API handlers validate methods and analysis bodies', () => {
    const methodResponse = responseMock();
    search({ method: 'POST', query: {} } as never, methodResponse as never);
    assert.equal(methodResponse.statusCode, 405);

    const invalidResponse = responseMock();
    analyse({ method: 'POST', body: { medicineIds: ['indian:1'] } } as never, invalidResponse as never);
    assert.equal(invalidResponse.statusCode, 400);

    const validResponse = responseMock();
    analyse({ method: 'POST', body: { medicineIds: ['indian:1', 'indian:2'] } } as never, validResponse as never);
    assert.equal(validResponse.statusCode, 200);
    assert.equal((validResponse.body as { data: unknown[] }).data.length, 1);
});

test('imported catalogue analysis evaluates every unique pair', () => {
      const response = responseMock();
      analyse({ method: 'POST', body: { medicineIds: ['indian:1', 'indian:2', 'indian:3', 'indian:4', 'indian:5'] } } as never, response as never);
      assert.equal(response.statusCode, 200);
      assert.equal((response.body as { data: unknown[] }).data.length, 10);
});
