import type { SearchResult } from '@aph/types';
import { apiClient } from './client';

export async function searchAll(q: string): Promise<SearchResult> {
  const { data } = await apiClient.get<SearchResult>('/search', { params: { q } });
  return data;
}
