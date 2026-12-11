import { liveQuery } from 'dexie'
import { useEffect, useState } from 'preact/hooks'

/**
 * Runs a database query and re-runs it whenever the tables it read change, like SwiftData's
 * `@Query`. Returns undefined until the first result arrives.
 */
export function useLive<T>(query: () => Promise<T>, deps: unknown[] = []): T | undefined {
  const [value, setValue] = useState<T>()
  useEffect(() => {
    const subscription = liveQuery(query).subscribe({
      next: setValue,
      error: (error) => console.error('Live query failed', error),
    })
    return () => subscription.unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return value
}
