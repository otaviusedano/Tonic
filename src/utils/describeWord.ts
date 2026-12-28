import type { Phone, PhoneticSyllable } from '@/types/pronunciation'
import { phoneToIpa, STRESS_MARK } from './arpabet'
import { syllabify } from './syllabify'
import { splitWrittenSyllables } from './writtenSyllables'

export interface WordDescription {
  syllables: PhoneticSyllable[]
  /** Written syllables, only when the en-US hyphenation agrees with the CMUdict syllable count */
  written: string[] | null
}

export const describeWord = (text: string, pronunciation: Phone[]): WordDescription => {
  const syllables = syllabify(pronunciation)
  const written = splitWrittenSyllables(text)
  return { syllables, written: written.length === syllables.length ? written : null }
}

export const syllableToIpa = ({ phones, stress }: PhoneticSyllable) =>
  `${STRESS_MARK[stress]}${phones.map(phoneToIpa).join('')}`

export const toIpa = (pronunciation: Phone[]) =>
  `/${syllabify(pronunciation).map(syllableToIpa).join('.')}/`
