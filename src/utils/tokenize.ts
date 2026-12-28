import type { WordToken } from '@/types/pronunciation'
import { addApostrophes } from './contractions'

const WORD_PATTERN = /[A-Za-z]+(?:['’][A-Za-z]+)*/g

export const tokenize = (text: string): WordToken[] =>
  Array.from(text.matchAll(WORD_PATTERN), ([match]) => ({
    text: match,
    key: match.toLowerCase().replace(/’/g, "'"),
  }))

/** Key to compare phrases; "dont" and "don't" count as the same. */
export const normalizePhrase = (text: string) =>
  tokenize(addApostrophes(text))
    .map(({ key }) => key)
    .join(' ')
