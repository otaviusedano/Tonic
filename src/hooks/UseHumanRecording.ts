import { useEffect, useState } from 'react'

import { findHumanRecording, type HumanRecording } from '@/services/commonsAudio'

interface LookupResult {
  word: string
  recording: HumanRecording | null
}

/** Looks up a US-accent human recording for a single word (null while loading or when none exists). */
const useHumanRecording = (word: string | null) => {
  const [lookup, setLookup] = useState<LookupResult | null>(null)

  useEffect(() => {
    if (!word) return
    let isActive = true
    findHumanRecording(word).then((recording) => isActive && setLookup({ word, recording }))
    return () => {
      isActive = false
    }
  }, [word])

  return lookup && lookup.word === word ? lookup.recording : null
}

export default useHumanRecording
