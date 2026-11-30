import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from '../utils/format'

/** Loads data with loading / error state. `deps` re-trigger the load; `reload()` forces it. */
export default function useAsync(loader, deps = [], { initial = null, enabled = true } = {}) {
  const [data, setData] = useState(initial)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState(null)
  const [tick, setTick] = useState(0)
  const loaderRef = useRef(loader)
  loaderRef.current = loader

  useEffect(() => {
    if (!enabled) return undefined
    let alive = true
    setLoading(true)
    setError(null)
    Promise.resolve()
      .then(() => loaderRef.current())
      .then((result) => alive && setData(result))
      .catch((e) => alive && setError(errorMessage(e)))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, enabled])

  const reload = useCallback(() => setTick((t) => t + 1), [])
  return { data, setData, loading, error, reload }
}

/** Debounces a fast-changing value (search inputs). */
export function useDebounced(value, delay = 350) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}
