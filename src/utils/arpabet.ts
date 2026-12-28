import type { Phone, Stress } from '@/types/pronunciation'

/**
 * ARPAbet → IPA, following the CMU Pronouncing Dictionary phone set
 * (39 phones) and the standard ARPABET/IPA correspondence table.
 */
const ARPABET_TO_IPA: Record<string, string> = {
  AA: 'ɑ',
  AE: 'æ',
  AH: 'ʌ',
  AO: 'ɔ',
  AW: 'aʊ',
  AY: 'aɪ',
  B: 'b',
  CH: 'tʃ',
  D: 'd',
  DH: 'ð',
  EH: 'ɛ',
  ER: 'ɝ',
  EY: 'eɪ',
  F: 'f',
  G: 'ɡ',
  HH: 'h',
  IH: 'ɪ',
  IY: 'i',
  JH: 'dʒ',
  K: 'k',
  L: 'l',
  M: 'm',
  N: 'n',
  NG: 'ŋ',
  OW: 'oʊ',
  OY: 'ɔɪ',
  P: 'p',
  R: 'ɹ',
  S: 's',
  SH: 'ʃ',
  T: 't',
  TH: 'θ',
  UH: 'ʊ',
  UW: 'u',
  V: 'v',
  W: 'w',
  Y: 'j',
  Z: 'z',
  ZH: 'ʒ',
}

/** Unstressed forms that have their own IPA symbol */
const UNSTRESSED_IPA: Record<string, string> = {
  AH: 'ə',
  ER: 'ɚ',
}

export const parseArpabet = (pronunciation: string): Phone[] =>
  pronunciation
    .trim()
    .split(/\s+/)
    .map((token) => {
      const match = token.match(/^([A-Z]+)([012])?$/)
      if (!match) return { symbol: token, stress: null }
      const [, symbol, digit] = match
      return { symbol, stress: digit === undefined ? null : (Number(digit) as Stress) }
    })

export const isVowel = (phone: Phone) => phone.stress !== null

export const phoneToIpa = ({ symbol, stress }: Phone) => {
  if (stress === 0 && UNSTRESSED_IPA[symbol]) return UNSTRESSED_IPA[symbol]
  return ARPABET_TO_IPA[symbol] ?? symbol.toLowerCase()
}

export const STRESS_MARK: Record<Stress, string> = {
  0: '',
  1: 'ˈ',
  2: 'ˌ',
}
