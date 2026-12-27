'use client';

import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { searchAll } from '@/lib/api/search';

export function useSearch(query: string) {
  const [debounced, setDebounced] = useState(query);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query), 300);
    return () => clearTimeout(id);
  }, [query]);

  return useQuery({
    queryKey: ['search', debounced],
    queryFn: () => searchAll(debounced),
    enabled: debounced.trim().length >= 2,
    staleTime: 10_000,
  });
}
