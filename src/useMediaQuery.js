import { useCallback, useSyncExternalStore } from 'react'

export default function useMediaQuery(query, serverMatches = false) {
  const subscribe = useCallback(update => {
    const media = window.matchMedia(query)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => serverMatches)
}
