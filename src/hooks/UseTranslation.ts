import { useCallback, useEffect, useState } from 'react'

import {
  createTranslator,
  getTranslatorAvailability,
  getTranslatorBackend,
  translate,
  type TranslatorBackend,
} from '@/services/translator'
import type { TranslatorAvailability } from '@/types/translator'
import { extractMarked, MARKERS, markWord, pickContextSense } from '@/utils/translation'

type TranslatorState = TranslatorAvailability | 'checking' | 'error'

/** Availability of the on-device translator, with a way to download it on a click. */
export const useTranslatorState = () => {
  const [state, setState] = useState<TranslatorState>('checking')
  const [progress, setProgress] = useState(0)
  const [backend, setBackend] = useState<TranslatorBackend | null>(null)

  useEffect(() => {
    let isActive = true
    getTranslatorBackend().then((value) => isActive && setBackend(value))
    getTranslatorAvailability().then((availability) => isActive && setState(availability))
    return () => {
      isActive = false
    }
  }, [])

  const enable = useCallback(async () => {
    setState('downloading')
    try {
      await createTranslator(setProgress)
      setState('available')
    } catch {
      setState('error')
    }
  }, [])

  return { state, progress, backend, enable }
}

/** Translation of the whole phrase (null while loading or when the translator is not ready). */
export const usePhraseTranslation = (phrase: string, isReady: boolean) => {
  const [result, setResult] = useState<{ phrase: string; text: string } | null>(null)
  const trimmed = phrase.trim()

  useEffect(() => {
    if (!isReady || !trimmed) return
    let isActive = true
    translate(trimmed)
      .then((text) => isActive && setResult({ phrase: trimmed, text }))
      .catch(() => undefined)
    return () => {
      isActive = false
    }
  }, [isReady, trimmed])

  return result && result.phrase === trimmed ? result.text : null
}

/** Short gloss shown under a word: no final period, lower-case unless the English word is capitalized. */
const toGloss = (word: string, translation: string) => {
  const gloss = translation.trim().replace(/[.!?]+$/, '')
  const isCapitalized = word[0] !== word[0]?.toLowerCase()
  return isCapitalized ? gloss : gloss.charAt(0).toLocaleLowerCase('pt-BR') + gloss.slice(1)
}

/** Each word translated on its own (out of context), keyed by the word as written; untranslated words are left out. */
export const useWordTranslations = (words: string[], isReady: boolean) => {
  const [glosses, setGlosses] = useState<Record<string, string>>({})
  const wordsKey = [...new Set(words)].join('\n')

  useEffect(() => {
    if (!isReady || !wordsKey) return
    let isActive = true
    wordsKey.split('\n').forEach((word) =>
      translate(word)
        .then((translation) => {
          if (!isActive) return
          const gloss = toGloss(word, translation)
          // A gloss equal to the word (names, "I", "a") adds nothing
          if (gloss.toLowerCase() === word.toLowerCase()) return
          setGlosses((current) => (current[word] === gloss ? current : { ...current, [word]: gloss }))
        })
        .catch(() => undefined),
    )
    return () => {
      isActive = false
    }
  }, [isReady, wordsKey])

  return glosses
}

export interface WordSense {
  /** Sense of the word in this phrase, when the five marked translations agree with the phrase translation */
  sense: string | null
  phraseTranslation: string
}

const findWordSense = async (words: string[], index: number): Promise<WordSense> => {
  const phraseTranslation = await translate(words.join(' '))
  if (words.length === 1) return { sense: phraseTranslation, phraseTranslation }
  const marked = await Promise.all(
    MARKERS.map((marker) =>
      translate(markWord(words, index, marker))
        .then((translation) => extractMarked(translation, marker))
        .catch(() => null),
    ),
  )
  return { sense: pickContextSense(marked, phraseTranslation), phraseTranslation }
}

export const useWordSense = (words: string[], index: number, isReady: boolean) => {
  const [result, setResult] = useState<{ key: string; value: WordSense } | null>(null)
  const key = `${index}:${words.join(' ')}`

  useEffect(() => {
    if (!isReady || words.length === 0) return
    let isActive = true
    findWordSense(words, index)
      .then((value) => isActive && setResult({ key, value }))
      .catch(() => undefined)
    return () => {
      isActive = false
    }
    // `key` captures words and index
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, key])

  return result?.key === key ? result.value : null
}
