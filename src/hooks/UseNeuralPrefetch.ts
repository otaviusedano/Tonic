import { useEffect, useMemo } from 'react'

import { cancelPrefetch, prefetchSpeech } from '@/services/neuralVoice'
import type { PhraseItem } from '@/utils/kokoroPhonemes'
import { toNeuralPhonemes } from './UsePronouncer'

export interface SpeechPrefetch {
  /** What to say; null when a word is missing from the dictionary */
  items: PhraseItem[] | null
  rate: number
}

/** Waits for typing to pause before generating audio nobody may play. */
const PREFETCH_DELAY_MS = 400

const toLine = (speed: number, phonemes: string) => `${speed}|${phonemes}`

const fromLine = (line: string) => {
  const separator = line.indexOf('|')
  return { speed: Number(line.slice(0, separator)), phonemes: line.slice(separator + 1) }
}

/**
 * Generates neural audio in the background, in the given order, so pressing
 * Ouvir plays at once instead of waiting about two seconds for the model.
 */
const useNeuralPrefetch = (requests: SpeechPrefetch[], isEnabled: boolean) => {
  // A string key keeps the effect from re-running when the same requests are rebuilt
  const requestsKey = useMemo(
    () =>
      requests
        .flatMap(({ items, rate }) => {
          const phonemes = toNeuralPhonemes(items)
          return phonemes ? [toLine(rate, phonemes)] : []
        })
        .join('\n'),
    [requests],
  )

  useEffect(() => {
    if (!isEnabled || !requestsKey) return
    const timer = setTimeout(() => prefetchSpeech(requestsKey.split('\n').map(fromLine)), PREFETCH_DELAY_MS)
    return () => {
      clearTimeout(timer)
      cancelPrefetch()
    }
  }, [isEnabled, requestsKey])
}

export default useNeuralPrefetch
