export type Stress = 0 | 1 | 2

/** One ARPAbet phone from the CMU Pronouncing Dictionary. Vowels carry a stress digit. */
export interface Phone {
  symbol: string
  stress: Stress | null
}

export interface PhoneticSyllable {
  phones: Phone[]
  stress: Stress
}

export interface WordToken {
  /** As typed or recognized, used for display */
  text: string
  /** Lower-cased key used to query the dictionary */
  key: string
}

export interface DictionaryWord extends WordToken {
  /** All CMUdict pronunciations; empty when the word is not in the dictionary */
  variants: Phone[][]
}

export type PhoneStatus = 'correct' | 'substituted' | 'missing'

export interface ScoredPhone extends Phone {
  status: PhoneStatus
  /** What the recognizer's transcript implies was said instead, when substituted */
  heardAs?: string
}

export interface WordScore {
  word: DictionaryWord
  /** CMUdict variant used as reference for this attempt */
  reference: Phone[]
  phones: ScoredPhone[]
  /** 0-100, null when the word is not in CMUdict */
  score: number | null
}

export interface PronunciationScore {
  /** 0-100 */
  overall: number
  words: WordScore[]
  heardText: string
  /** Extra sounds the transcript has that the reference does not */
  insertions: number
  /** Target words without CMUdict data, left out of the score */
  unscoredWords: string[]
  /** Recognized words without CMUdict data */
  unknownHeardWords: string[]
  /** Recognizer confidence (0-1) as reported by the browser, when available */
  confidence: number | null
}

export interface Attempt {
  id: string
  target: string
  createdAt: number
  result: PronunciationScore
  /** Blob URL of the learner's own voice; memory only, never saved */
  recordingUrl: string | null
}
