import { useCallback, useEffect, useRef } from 'react'

import type { Attempt } from '@/types/pronunciation'

/**
 * After an attempt, speaks the reference once the learner's own recording has
 * been played back, so the two can be compared. Only attempts announced with
 * `expect` count: going back to an older phrase stays silent.
 */
const useReferenceAfterAttempt = (latest: Attempt | null, isRevealed: boolean, speakReference: () => void) => {
  const isExpected = useRef(false)
  const latestId = latest?.id

  useEffect(() => {
    if (!isExpected.current || !latestId || !isRevealed) return
    isExpected.current = false
    speakReference()
    // Runs once per attempt, not whenever the callback changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestId, isRevealed])

  return useCallback((expected: boolean) => {
    isExpected.current = expected
  }, [])
}

export default useReferenceAfterAttempt
