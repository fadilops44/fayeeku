import { useEffect, useMemo, useState } from 'react';

export interface PaginationState {
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
}

// Découpe une liste déjà chargée en pages. `resetKey` (recherche, filtre) ramène à la page 1 quand il change ;
// le rafraîchissement automatique des données, lui, garde la page courante (bornée à la dernière page).
export function usePagination<T>(items: T[], initialSize = 10, resetKey?: unknown) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialSize);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, pageCount);

  useEffect(() => setPage(1), [resetKey, pageSize]);

  const pageItems = useMemo(() => items.slice((current - 1) * pageSize, current * pageSize), [items, current, pageSize]);
  const pagination: PaginationState = { page: current, pageCount, pageSize, total: items.length, setPage, setPageSize };
  return { pageItems, pagination };
}
