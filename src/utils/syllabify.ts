import type { Phone, PhoneticSyllable } from '@/types/pronunciation'
import { isVowel } from './arpabet'

/**
 * Legal English syllable onsets (General American), from the standard
 * phonotactic description of English onsets. Used with the Maximal Onset
 * Principle: consonants between two vowels go to the next syllable as long
 * as they form a legal onset.
 */
const LEGAL_ONSETS = new Set([
  // single consonants (every consonant except NG)
  'B', 'CH', 'D', 'DH', 'F', 'G', 'HH', 'JH', 'K', 'L', 'M', 'N', 'P', 'R',
  'S', 'SH', 'T', 'TH', 'V', 'W', 'Y', 'Z', 'ZH',
  // stop / fricative + approximant
  'P L', 'B L', 'K L', 'G L', 'F L', 'S L',
  'P R', 'B R', 'T R', 'D R', 'K R', 'G R', 'F R', 'TH R', 'SH R',
  'T W', 'D W', 'K W', 'G W', 'S W', 'TH W',
  'P Y', 'B Y', 'K Y', 'G Y', 'M Y', 'F Y', 'V Y', 'HH Y',
  // s + stop / nasal / f
  'S P', 'S T', 'S K', 'S M', 'S N', 'S F',
  // s + stop + approximant
  'S P L', 'S P R', 'S T R', 'S K R', 'S K W', 'S K L', 'S P Y', 'S K Y',
])

const isLegalOnset = (consonants: Phone[]) =>
  LEGAL_ONSETS.has(consonants.map((phone) => phone.symbol).join(' '))

/** Splits a CMUdict pronunciation into phonetic syllables (one per vowel). */
export const syllabify = (phones: Phone[]): PhoneticSyllable[] => {
  const vowelIndexes = phones.flatMap((phone, index) => (isVowel(phone) ? [index] : []))
  if (vowelIndexes.length === 0) return [{ phones, stress: 0 }]

  const boundaries = [0]
  for (let i = 0; i < vowelIndexes.length - 1; i++) {
    const clusterStart = vowelIndexes[i] + 1
    const nextVowel = vowelIndexes[i + 1]
    let onsetStart = nextVowel
    for (let start = clusterStart; start < nextVowel; start++) {
      if (isLegalOnset(phones.slice(start, nextVowel))) {
        onsetStart = start
        break
      }
    }
    boundaries.push(onsetStart)
  }
  boundaries.push(phones.length)

  return vowelIndexes.map((vowelIndex, i) => ({
    phones: phones.slice(boundaries[i], boundaries[i + 1]),
    stress: phones[vowelIndex].stress ?? 0,
  }))
}
