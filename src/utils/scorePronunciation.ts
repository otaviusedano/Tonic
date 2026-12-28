import type {
  DictionaryWord,
  Phone,
  PronunciationScore,
  ScoredPhone,
  WordScore,
} from '@/types/pronunciation'
import { align, editDistance } from './alignment'

interface ScoreInput {
  target: DictionaryWord[]
  heard: DictionaryWord[]
  heardText: string
  confidence: number | null
}

/** Phones are compared without the stress digit (AH0 and AH1 are the same sound class). */
const symbolsOf = (phones: Phone[]) => phones.map(({ symbol }) => symbol)

const flattenReferences = (references: Phone[][]) => references.flat()

/**
 * Picks, for each target word, the CMUdict variant that best matches what was
 * heard. Every CMUdict variant is an accepted American pronunciation, so the
 * learner should not lose points for using a valid alternative.
 */
const chooseReferences = (scorable: DictionaryWord[], heardSymbols: string[]) => {
  const references = scorable.map(({ variants }) => variants[0])

  scorable.forEach(({ variants }, wordIndex) => {
    if (variants.length < 2) return
    let bestDistance = editDistance(symbolsOf(flattenReferences(references)), heardSymbols)
    variants.slice(1).forEach((variant) => {
      const candidate = references.with(wordIndex, variant)
      const distance = editDistance(symbolsOf(flattenReferences(candidate)), heardSymbols)
      if (distance < bestDistance) {
        bestDistance = distance
        references[wordIndex] = variant
      }
    })
  })

  return references
}

export const scorePronunciation = ({
  target,
  heard,
  heardText,
  confidence,
}: ScoreInput): PronunciationScore => {
  const scorable = target.filter(({ variants }) => variants.length > 0)
  const heardPhones = heard.flatMap(({ variants }) => variants[0] ?? [])
  const heardSymbols = symbolsOf(heardPhones)

  const references = chooseReferences(scorable, heardSymbols)
  const targetPhones = flattenReferences(references)
  const { ops } = align(symbolsOf(targetPhones), heardSymbols)

  const scoredPhones: ScoredPhone[] = targetPhones.map((phone) => ({ ...phone, status: 'missing' }))
  let insertions = 0
  ops.forEach((op) => {
    if (op.type === 'ins') {
      insertions++
      return
    }
    if (op.type === 'del') return
    scoredPhones[op.target] = {
      ...targetPhones[op.target],
      status: op.type === 'match' ? 'correct' : 'substituted',
      heardAs: op.type === 'sub' ? heardPhones[op.heard].symbol : undefined,
    }
  })

  let cursor = 0
  const scoredByWord = new Map<DictionaryWord, WordScore>()
  scorable.forEach((word, index) => {
    const reference = references[index]
    const phones = scoredPhones.slice(cursor, cursor + reference.length)
    cursor += reference.length
    const correct = phones.filter(({ status }) => status === 'correct').length
    scoredByWord.set(word, {
      word,
      reference,
      phones,
      score: Math.round((correct / reference.length) * 100),
    })
  })

  const words: WordScore[] = target.map(
    (word) => scoredByWord.get(word) ?? { word, reference: [], phones: [], score: null },
  )

  const correctTotal = scoredPhones.filter(({ status }) => status === 'correct').length
  const denominator = targetPhones.length + insertions
  const overall = denominator === 0 ? 0 : Math.round((correctTotal / denominator) * 100)

  return {
    overall,
    words,
    heardText,
    insertions,
    unscoredWords: target.filter(({ variants }) => variants.length === 0).map(({ text }) => text),
    unknownHeardWords: heard.filter(({ variants }) => variants.length === 0).map(({ text }) => text),
    confidence,
  }
}
