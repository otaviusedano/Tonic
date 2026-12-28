import { normalizePhrase } from '@/utils/tokenize'
import { readJson, writeJson } from './storage'

export const SAVED_PHRASES_KEY = 'tonic.saved-phrases'

export interface ScoreEntry {
  score: number
  at: number
}

export interface SavedPhrase {
  id: string
  text: string
  savedAt: number
  updatedAt: number
  lastScore: number | null
  bestScore: number | null
  /** Score of every repetition, oldest first (cards saved before this field existed have none) */
  history?: ScoreEntry[]
}

const MAX_HISTORY = 100

type Listener = () => void

let phrases: SavedPhrase[] = readJson<SavedPhrase[]>(SAVED_PHRASES_KEY, [])
const listeners = new Set<Listener>()

const commit = (next: SavedPhrase[]) => {
  phrases = next
  writeJson(SAVED_PHRASES_KEY, phrases)
  listeners.forEach((listener) => listener())
}

export const getSavedPhrases = () => phrases

export const subscribeSavedPhrases = (listener: Listener) => {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key !== SAVED_PHRASES_KEY) return
    phrases = readJson<SavedPhrase[]>(SAVED_PHRASES_KEY, [])
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export const findSaved = (text: string) => {
  const key = normalizePhrase(text)
  return phrases.find((phrase) => normalizePhrase(phrase.text) === key) ?? null
}

/** Saves a phrase as a card, keeping the scores of repetitions already made in this session. */
export const savePhrase = (text: string, history: ScoreEntry[] = []) => {
  if (!text.trim() || findSaved(text)) return
  const now = Date.now()
  const scores = history.map(({ score }) => score)
  commit([
    {
      id: crypto.randomUUID(),
      text: text.trim(),
      savedAt: now,
      updatedAt: now,
      lastScore: scores.at(-1) ?? null,
      bestScore: scores.length ? Math.max(...scores) : null,
      history: history.slice(-MAX_HISTORY),
    },
    ...phrases,
  ])
}

export const removePhrase = (id: string) => commit(phrases.filter((phrase) => phrase.id !== id))

/** Called after every attempt; only saved phrases are updated. */
export const recordSavedScore = (text: string, score: number) => {
  const saved = findSaved(text)
  if (!saved) return
  commit(
    phrases.map((phrase) =>
      phrase.id === saved.id
        ? {
            ...phrase,
            lastScore: score,
            bestScore: Math.max(phrase.bestScore ?? 0, score),
            updatedAt: Date.now(),
            history: [...(phrase.history ?? []), { score, at: Date.now() }].slice(-MAX_HISTORY),
          }
        : phrase,
    ),
  )
}
