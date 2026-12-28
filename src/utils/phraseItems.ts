import type { DictionaryWord } from '@/types/pronunciation'
import type { PhraseItem } from './kokoroPhonemes'

const ITEM_PATTERN = /[A-Za-z]+(?:['’][A-Za-z]+)*|[,.!?;:]/g

/**
 * Words (with their first CMUdict pronunciation) and punctuation, in order.
 * Returns null when a word has no CMUdict entry, since the neural voice
 * only speaks from dictionary phonemes.
 */
export const toPhraseItems = (text: string, words: DictionaryWord[]): PhraseItem[] | null => {
  const items: PhraseItem[] = []
  let wordIndex = 0
  for (const [match] of text.matchAll(ITEM_PATTERN)) {
    if (/^[,.!?;:]$/.test(match)) {
      if (items.length > 0) items.push({ punctuation: match })
      continue
    }
    const pronunciation = words[wordIndex++]?.variants[0]
    if (!pronunciation) return null
    items.push({ pronunciation })
  }
  return items.length > 0 ? items : null
}
