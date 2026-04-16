/**
 * config.api.ts
 * Fetches UI configuration from the API.
 * Returns the full ui-config.json shape.
 */
import client from './api.client';
import './mock.adapter';
import { UIConfig } from '../types/config.types';

export const configApi = {
  getUIConfig: (): Promise<UIConfig> =>
    client.get<UIConfig>('/config').then((r) => r.data),
};
