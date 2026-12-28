import { describe, expect, it } from 'vitest'
import { dictionary } from 'cmu-pronouncing-dictionary'
import { toDictionaryWords } from '@/services/dictionary'
import { phoneToIpa, STRESS_MARK } from '@/utils/arpabet'
import { scorePronunciation } from '@/utils/scorePronunciation'
import { syllabify } from '@/utils/syllabify'
import { tokenize } from '@/utils/tokenize'
import { splitWrittenSyllables } from '@/utils/writtenSyllables'

const words = (text: string) => toDictionaryWords(dictionary, tokenize(text))
const score = (target: string, heard: string) =>
  scorePronunciation({ target: words(target), heard: words(heard), heardText: heard, confidence: null })

const ipaSyllables = (word: string) =>
  syllabify(words(word)[0].variants[0])
    .map((s) => STRESS_MARK[s.stress] + s.phones.map(phoneToIpa).join(''))
    .join('.')

describe('syllabify', () => {
  it.each([
    ['beautiful', 'ˈbju.tə.fəl'],
    ['water', 'ˈwɔ.tɚ'],
    ['pronunciation', 'pɹoʊ.ˌnʌn.si.ˈeɪ.ʃən'],
    ['extra', 'ˈɛk.stɹə'],
    ['thought', 'ˈθɔt'],
  ])('%s', (word, expected) => {
    expect(ipaSyllables(word)).toBe(expected)
  })
})

describe('written syllables', () => {
  it('uses en-US patterns', () => {
    expect(splitWrittenSyllables('beautiful')).toEqual(['beau', 'ti', 'ful'])
  })
})

describe('scorePronunciation', () => {
  it('is 100 when the transcript matches', () => {
    expect(score('I thought about it', 'I thought about it').overall).toBe(100)
  })

  it('accepts homophones (same phones)', () => {
    expect(score('their', 'there').overall).toBe(100)
  })

  it('accepts any CMUdict variant', () => {
    expect(score('read the book', 'red the book').overall).toBe(100)
  })

  it('penalizes a different word', () => {
    const result = score('think', 'sink')
    expect(result.words[0].score).toBe(75)
    expect(result.words[0].phones[0]).toMatchObject({ symbol: 'TH', status: 'substituted', heardAs: 'S' })
  })

  it('marks missing words', () => {
    const result = score('very good', 'good')
    expect(result.words[0].score).toBe(0)
    expect(result.words[1].score).toBe(100)
  })

  it('reports words without dictionary data', () => {
    expect(score('hello zzqx', 'hello').unscoredWords).toEqual(['zzqx'])
  })
})
