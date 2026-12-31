import { useEffect, useRef } from 'react'

// Count time with the prompt visible, excluding hidden tabs and open dialogs.
export function useElapsed(index: number, cleanup?: () => void) {
  const elapsed = useRef(0),
    start = useRef(0)
  useEffect(() => {
    elapsed.current = 0
    const dialog = document.querySelector('dialog')
    const update = () => {
      const now = performance.now()
      if (start.current) elapsed.current += now - start.current
      start.current = document.hidden || dialog?.open ? 0 : now
    }
    update()
    document.addEventListener('visibilitychange', update)
    dialog?.addEventListener('toggle', update)
    return () => {
      start.current = 0
      cleanup?.()
      document.removeEventListener('visibilitychange', update)
      dialog?.removeEventListener('toggle', update)
    }
  }, [index, cleanup])
  return () => (elapsed.current + (start.current ? performance.now() - start.current : 0)) / 1000
}
