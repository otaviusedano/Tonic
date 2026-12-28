import { hyphenateSync } from 'hyphen/en-us'

const SEPARATOR = '·'

/**
 * Written syllable breaks from the TeX en-US hyphenation patterns
 * (Liang's algorithm). Those patterns mark where a word may be broken in
 * print, which matches spoken syllables most of the time but not always,
 * so callers only use them when the count agrees with CMUdict.
 */
export const splitWrittenSyllables = (word: string) =>
  hyphenateSync(word, { hyphenChar: SEPARATOR, minWordLength: 2 }).split(SEPARATOR)
