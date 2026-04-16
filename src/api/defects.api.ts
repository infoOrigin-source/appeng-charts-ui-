/**
 * defects.api.ts
 * All defect-related API calls.
 * Swap mock.adapter import for nothing (remove it) when
 * a real backend is ready — no other changes needed.
 */
import client from './api.client';
import './mock.adapter'; // activate mock interceptor
import { Defect } from '../types';

export const defectsApi = {
  getAll: (): Promise<Defect[]> =>
    client.get<Defect[]>('/defects').then((r) => r.data),

  create: (defect: Defect): Promise<Defect> =>
    client.post<Defect>('/defects', defect).then((r) => r.data),

  update: (id: string, defect: Defect): Promise<Defect> =>
    client.put<Defect>(`/defects/${id}`, defect).then((r) => r.data),

  remove: (id: string): Promise<{ id: string }> =>
    client.delete<{ id: string }>(`/defects/${id}`).then((r) => r.data),

  classify: (description: string): Promise<{ category: string; severity: string; potentialAssignee: string }> =>
    client.post('/ai/classify', { description }).then((r) => r.data),
};
