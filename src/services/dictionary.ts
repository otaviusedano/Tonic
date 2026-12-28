import type { DictionaryWord, Phone, WordToken } from '@/types/pronunciation'
import { parseArpabet } from '@/utils/arpabet'

export type PronouncingDictionary = Record<string, string>

let dictionaryPromise: Promise<PronouncingDictionary> | null = null

/** Lazily loads the CMU Pronouncing Dictionary (~134k words, ~4.7 MB). */
export const loadDictionary = () => {
  dictionaryPromise ??= import('cmu-pronouncing-dictionary').then(({ dictionary }) => dictionary)
  return dictionaryPromise
}

/** CMUdict lists alternative pronunciations as `word`, `word(2)`, `word(3)`… */
export const lookupVariants = (dictionary: PronouncingDictionary, key: string): Phone[][] => {
  const variants: Phone[][] = []
  const first = dictionary[key]
  if (!first) return variants

  variants.push(parseArpabet(first))
  for (let index = 2; dictionary[`${key}(${index})`]; index++) {
    variants.push(parseArpabet(dictionary[`${key}(${index})`]))
  }
  return variants
}

export const toDictionaryWords = (
  dictionary: PronouncingDictionary,
  tokens: WordToken[],
): DictionaryWord[] => tokens.map((token) => ({ ...token, variants: lookupVariants(dictionary, token.key) }))
