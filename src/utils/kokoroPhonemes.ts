import type { Phone } from '@/types/pronunciation'

/**
 * CMUdict (ARPAbet) → Misaki American phonemes, the input alphabet Kokoro
 * v1.0 was trained on (hexgrad/misaki, EN_PHONES.md). Stressed and
 * unstressed AH / ER get different symbols, as in Misaki.
 */
const ARPABET_TO_MISAKI: Record<string, string> = {
  AA: 'ɑ',
  AE: 'æ',
  AH: 'ʌ',
  AO: 'ɔ',
  AW: 'W',
  AY: 'I',
  B: 'b',
  CH: 'ʧ',
  D: 'd',
  DH: 'ð',
  EH: 'ɛ',
  ER: 'ɜɹ',
  EY: 'A',
  F: 'f',
  G: 'ɡ',
  HH: 'h',
  IH: 'ɪ',
  IY: 'i',
  JH: 'ʤ',
  K: 'k',
  L: 'l',
  M: 'm',
  N: 'n',
  NG: 'ŋ',
  OW: 'O',
  OY: 'Y',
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

const UNSTRESSED_MISAKI: Record<string, string> = {
  AH: 'ə',
  ER: 'əɹ',
}

const STRESS_SYMBOL: Record<number, string> = { 1: 'ˈ', 2: 'ˌ' }

/** Misaki American vocabulary plus the punctuation Kokoro accepts. */
const KOKORO_VOCAB = new Set([...'AIWYbdfhijklmnpstuvwzðŋɑɔəɛɜɡɪɹʃʊʌʒʤʧˈˌθᵊOæɾᵻ', ...';:,.!? '])

export const MAX_KOKORO_TOKENS = 510

/** What each character of the phoneme string stands for. */
export type KokoroSegment =
  | { kind: 'phone'; wordIndex: number; phoneIndex: number }
  | { kind: 'stress'; wordIndex: number; phoneIndex: number }
  | { kind: 'pause' }

export interface KokoroInput {
  phonemes: string
  /** One entry per character of `phonemes` */
  segments: KokoroSegment[]
}

export interface PhraseItem {
  /** Pronunciation of a word, or a punctuation mark that becomes a pause */
  pronunciation?: Phone[]
  punctuation?: string
}

export const phoneToMisaki = ({ symbol, stress }: Phone) => {
  if (stress === 0 && UNSTRESSED_MISAKI[symbol]) return UNSTRESSED_MISAKI[symbol]
  return ARPABET_TO_MISAKI[symbol] ?? ''
}

/** Builds the Kokoro phoneme string and remembers which word/phone produced each character. */
export const buildKokoroInput = (items: PhraseItem[]): KokoroInput => {
  let phonemes = ''
  const segments: KokoroSegment[] = []
  const push = (text: string, segment: KokoroSegment) => {
    for (const char of text) {
      phonemes += char
      segments.push(segment)
    }
  }

  let wordIndex = 0
  items.forEach((item) => {
    if (item.punctuation) {
      if (phonemes.endsWith(' ')) {
        phonemes = phonemes.slice(0, -1)
        segments.pop()
      }
      push(`${item.punctuation} `, { kind: 'pause' })
      return
    }
    if (!item.pronunciation) return
    item.pronunciation.forEach((phone, phoneIndex) => {
      const stress = phone.stress ? STRESS_SYMBOL[phone.stress] : ''
      if (stress) push(stress, { kind: 'stress', wordIndex, phoneIndex })
      push(phoneToMisaki(phone), { kind: 'phone', wordIndex, phoneIndex })
    })
    push(' ', { kind: 'pause' })
    wordIndex++
  })

  while (phonemes.endsWith(' ')) {
    phonemes = phonemes.slice(0, -1)
    segments.pop()
  }
  return { phonemes, segments }
}

export const isKokoroCompatible = ({ phonemes }: KokoroInput) =>
  phonemes.length > 0 && phonemes.length <= MAX_KOKORO_TOKENS && [...phonemes].every((char) => KOKORO_VOCAB.has(char))

/** Kokoro predicts durations in frames of 600 samples at 24 kHz. */
export const KOKORO_SAMPLE_RATE = 24_000
export const KOKORO_FRAME_SAMPLES = 600
const FRAME_MS = (KOKORO_FRAME_SAMPLES / KOKORO_SAMPLE_RATE) * 1000

export interface TimedPhone {
  /** ARPAbet symbol, or null for a pause between words */
  symbol: string | null
  wordIndex: number | null
  startMs: number
  endMs: number
}

/**
 * Turns Kokoro's per-token durations (pads included) into a phone timeline.
 * Each duration is rounded to whole frames (at least 1); stress marks are
 * merged into the vowel that follows.
 */
export const durationsToTimeline = (
  input: KokoroInput,
  durations: ArrayLike<number>,
  symbols: string[][],
  /** Length of the generated audio; when given, the timeline is stretched to end exactly with it */
  totalSamples?: number,
): TimedPhone[] => {
  const frames = Array.from(durations, (value) => Math.max(1, Math.round(value)))
  let cursor = frames[0] * FRAME_MS
  const timeline: (TimedPhone & { phoneIndex: number | null })[] = []

  input.segments.forEach((segment, index) => {
    const start = cursor
    cursor += frames[index + 1] * FRAME_MS
    const last = timeline.at(-1)

    if (segment.kind === 'pause') {
      if (last && last.symbol === null) last.endMs = cursor
      else timeline.push({ symbol: null, wordIndex: null, phoneIndex: null, startMs: start, endMs: cursor })
      return
    }

    // Stress marks and the two characters of ER (ɜɹ / əɹ) belong to one phone
    if (last && last.wordIndex === segment.wordIndex && last.phoneIndex === segment.phoneIndex) {
      last.endMs = cursor
      return
    }
    timeline.push({
      symbol: symbols[segment.wordIndex][segment.phoneIndex],
      wordIndex: segment.wordIndex,
      phoneIndex: segment.phoneIndex,
      startMs: start,
      endMs: cursor,
    })
  })

  const audioMs = totalSamples ? (totalSamples / KOKORO_SAMPLE_RATE) * 1000 : null
  const scale = audioMs && cursor > 0 ? audioMs / (cursor + frames.at(-1)! * FRAME_MS) : 1
  return timeline.map(({ symbol, wordIndex, startMs, endMs }) => ({
    symbol,
    wordIndex,
    startMs: startMs * scale,
    endMs: endMs * scale,
  }))
}
