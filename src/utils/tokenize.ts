import type { WordToken } from '@/types/pronunciation'

const WORD_PATTERN = /[A-Za-z]+(?:['’][A-Za-z]+)*/g

export const tokenize = (text: string): WordToken[] =>
  Array.from(text.matchAll(WORD_PATTERN), ([match]) => ({
    text: match,
    key: match.toLowerCase().replace(/’/g, "'"),
  }))

export const normalizePhrase = (text: string) =>
  tokenize(text)
    .map(({ key }) => key)
    .join(' ')
