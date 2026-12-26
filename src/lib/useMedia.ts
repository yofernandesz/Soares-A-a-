import { useSyncExternalStore } from 'react'
export const useMedia = (q: string) =>
  useSyncExternalStore((cb) => {
    const mq = matchMedia(q)
    mq.addEventListener('change', cb)
    return () => mq.removeEventListener('change', cb)
  }, () => matchMedia(q).matches)
