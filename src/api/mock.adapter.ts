/**
 * mock.adapter.ts
 * Intercepts axios requests and returns mock data with configurable delay.
 * Handles any registered entity store generically — add new entities by
 * inserting into STORES below. Zero changes needed in components or hooks.
 *
 * Replace this file's internals with real endpoints when the backend is ready.
 */
import client from './api.client';
import { classifyMockDescription, MOCK_ENTITY_DATA } from '../data/mock-data';

const DELAY = 600; // ms

function mockDelay<T>(data: T, ms = DELAY): Promise<{ data: T }> {
  return new Promise((resolve) => setTimeout(() => resolve({ data }), ms));
}

// ─── Generic entity stores — add new entities here ───────────────────────────
//     key = URL segment (e.g. "defects" matches /defects and /defects/:id)
const STORES = new Map<string, any[]>(Object.entries(MOCK_ENTITY_DATA).map(([key, records]) => [key, [...records]]));

// ─── Intercept all requests via axios adapter ─────────────────────────────────
client.defaults.adapter = async (config: any) => {
  const url: string    = config.url ?? '';
  const method: string = (config.method ?? 'get').toLowerCase();
  const body           = config.data ? JSON.parse(config.data) : undefined;

  // ── Legacy config endpoint (kept for backward compat) ──────────────────────
  if (url === '/config' && method === 'get') {
    return buildResponse({}, config);
  }

  // ── AI classify endpoint ────────────────────────────────────────────────────
  if (url === '/ai/classify' && method === 'post') {
    const result = await mockDelay(classifyMockDescription(body?.description ?? ''), 1500);
    return buildResponse(result.data, config);
  }

  // ── Generic entity CRUD ─────────────────────────────────────────────────────
  // Parse URL: "/defects" → entity="defects", id=undefined
  //            "/defects/DEF-001" → entity="defects", id="DEF-001"
  const parts  = url.replace(/^\//, '').split('/').filter(Boolean);
  const entity = parts[0];
  const id     = parts[1] ? decodeURIComponent(parts[1]) : undefined;

  if (entity && STORES.has(entity)) {
    const store = STORES.get(entity)!;

    // GET /entity
    if (!id && method === 'get') {
      const result = await mockDelay([...store]);
      return buildResponse(result.data, config);
    }

    // POST /entity
    if (!id && method === 'post') {
      const newItem = { ...body };
      store.unshift(newItem);
      const result = await mockDelay(newItem, 300);
      return buildResponse(result.data, config, 201);
    }

    // PUT /entity/:id
    if (id && method === 'put') {
      const idx = store.findIndex((item) => item.id === id);
      if (idx >= 0) store[idx] = { ...store[idx], ...body };
      const updated = store[idx >= 0 ? idx : 0];
      const result  = await mockDelay(updated, 300);
      return buildResponse(result.data, config);
    }

    // DELETE /entity/:id
    if (id && method === 'delete') {
      const before = store.length;
      const filtered = store.filter((item) => item.id !== id);
      STORES.set(entity, filtered);
      // mutate same array reference so subsequent reads are consistent
      store.length = 0;
      filtered.forEach((item) => store.push(item));
      const result = await mockDelay({ id, deleted: before !== filtered.length }, 200);
      return buildResponse(result.data, config);
    }
  }

  return buildResponse({ error: 'Not Found' }, config, 404);
};

// ─── Build axios-compatible response shape ────────────────────────────────────
function buildResponse(data: any, config: any, status = 200) {
  return Promise.resolve({
    data,
    status,
    statusText: status === 200 ? 'OK' : status === 201 ? 'Created' : 'Not Found',
    headers:    { 'content-type': 'application/json' },
    config,
    request:    {},
  });
}

export {};
