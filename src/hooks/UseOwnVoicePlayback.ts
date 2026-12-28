import { useCallback, useEffect, useRef, useState } from 'react'

import type { Attempt } from '@/types/pronunciation'

/**
 * Plays the learner's own recording right after an attempt and holds the
 * score back until it ends (or is skipped). Also lets them replay it.
 */
const useOwnVoicePlayback = (latest: Attempt | null) => {
  const [revealedId, setRevealedId] = useState<string | null>(null)
  const [playingId, setPlayingId] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const stopAudio = useCallback(() => {
    audioRef.current?.pause()
    audioRef.current = null
    setPlayingId(null)
  }, [])

  const play = useCallback(
    (attempt: Attempt) => {
      audioRef.current?.pause()
      if (!attempt.recordingUrl) return
      const audio = new Audio(attempt.recordingUrl)
      audioRef.current = audio
      const done = () => {
        if (audioRef.current !== audio) return
        audioRef.current = null
        setPlayingId(null)
        setRevealedId(attempt.id)
      }
      audio.onplaying = () => setPlayingId(attempt.id)
      audio.onended = done
      audio.onerror = done
      audio.play().catch(done)
    },
    [],
  )

  const latestId = latest?.id
  useEffect(() => {
    if (latest && latest.id !== revealedId) play(latest)
    // Only react to a new attempt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestId])

  useEffect(() => () => audioRef.current?.pause(), [])

  const skip = useCallback(() => {
    stopAudio()
    if (latestId) setRevealedId(latestId)
  }, [latestId, stopAudio])

  return {
    isPlayingOwn: latest !== null && playingId === latest.id,
    isRevealed: latest !== null && (revealedId === latest.id || !latest.recordingUrl),
    replay: () => latest && play(latest),
    skip,
  }
}

export default useOwnVoicePlayback
