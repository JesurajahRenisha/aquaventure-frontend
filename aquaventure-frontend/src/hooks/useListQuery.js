import { useState } from 'react'
import useAsync, { useDebounced } from './useAsync'

/**
 * Paged list state for admin/provider tables.
 * loader(params) must resolve to a Spring PageResponse { content, totalElements, ... }.
 */
export default function useListQuery(loader, { size = 10, sort, initialFilters = {}, extraDeps = [] } = {}) {
  const [page, setPage] = useState(0)
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState(initialFilters)
  const debouncedQ = useDebounced(q)
  const params = { page, size, ...(sort ? { sort } : {}), ...(debouncedQ ? { q: debouncedQ } : {}) }
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) params[k] = v
  })
  const state = useAsync(() => loader(params), [JSON.stringify(params), ...extraDeps])
  return {
    ...state,
    rows: state.data?.content ?? [],
    total: state.data?.totalElements ?? 0,
    page,
    size,
    setPage,
    q,
    setQ: (v) => { setQ(v); setPage(0) },
    filters,
    setFilter: (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(0) },
    resetFilters: () => { setFilters(initialFilters); setQ(''); setPage(0) },
  }
}
