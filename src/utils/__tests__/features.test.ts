import { describe, expect, it } from 'vitest'
import { dictionary } from 'cmu-pronouncing-dictionary'
import { toDictionaryWords } from '@/services/dictionary'
import { findExpressions, findWordEntry } from '@/utils/expressions'
import { buildKokoroInput, durationsToTimeline, isKokoroCompatible } from '@/utils/kokoroPhonemes'
import { MOUTH_POSES, poseAt } from '@/utils/mouthPoses'
import { toPhraseItems } from '@/utils/phraseItems'
import { alignWordStart, estimateTimeline } from '@/utils/timeline'
import { tokenize } from '@/utils/tokenize'
import { extractMarked, MARKERS, markWord, pickContextSense } from '@/utils/translation'

const words = (text: string) => toDictionaryWords(dictionary, tokenize(text))

const CMU_PHONES = 'AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split(' ')

describe('Kokoro phonemes', () => {
  it('converts CMUdict to Misaki American notation with stress before the vowel', () => {
    const items = toPhraseItems('Hello, world!', words('Hello, world!'))
    expect(items).not.toBeNull()
    const input = buildKokoroInput(items ?? [])
    expect(input.phonemes).toBe('həlˈO, wˈɜɹld!')
    expect(input.segments).toHaveLength([...input.phonemes].length)
    expect(isKokoroCompatible(input)).toBe(true)
  })

  it('refuses phrases with words outside CMUdict', () => {
    expect(toPhraseItems('hello zzqx', words('hello zzqx'))).toBeNull()
  })

  it('maps token durations to phones, merging stress marks and ER', () => {
    const text = 'her'
    const items = toPhraseItems(text, words(text)) ?? []
    const input = buildKokoroInput(items)
    expect(input.phonemes).toBe('hˈɜɹ')
    // pad, h, ˈ, ɜ, ɹ, pad  (frames of 25 ms)
    const timeline = durationsToTimeline(input, [2, 3, 1, 4, 2, 2], [['HH', 'ER']])
    expect(timeline).toEqual([
      { symbol: 'HH', wordIndex: 0, startMs: 50, endMs: 125 },
      { symbol: 'ER', wordIndex: 0, startMs: 125, endMs: 300 },
    ])
  })
})

describe('mouth poses', () => {
  it('cover all 39 CMUdict phonemes', () => {
    expect(Object.keys(MOUTH_POSES).sort()).toEqual([...CMU_PHONES].sort())
  })

  it('glide diphthongs toward their second vowel', () => {
    expect(poseAt('AY', 1).jaw).toBeCloseTo(MOUTH_POSES.IY.jaw)
    expect(poseAt('AY', 0).jaw).toBeCloseTo(MOUTH_POSES.AY.jaw)
  })
})

describe('estimated timeline', () => {
  it('splits a known duration evenly and realigns on word boundaries', () => {
    const timeline = estimateTimeline([[{ symbol: 'HH', stress: null }, { symbol: 'AY', stress: 1 }], [{ symbol: 'AY', stress: 1 }]], 300)
    expect(timeline.map(({ startMs }) => startMs)).toEqual([0, 100, 200])
    expect(alignWordStart(timeline, 1, 260)[2].startMs).toBe(260)
  })
})

describe('translation in context', () => {
  it('marks and extracts the word', () => {
    const marker = MARKERS[0]
    expect(markWord(['I', 'like', 'it'], 1, marker)).toBe('I [like] it')
    expect(extractMarked('Eu [gosto] disso', marker)).toBe('gosto')
  })

  it('accepts only senses present in the phrase translation', () => {
    expect(pickContextSense(['gosto', 'gosto', 'curto', null, 'gosto'], 'Eu gosto disso.')).toBe('gosto')
    expect(pickContextSense(['como', 'como'], 'Eu gosto disso.')).toBeNull()
  })
})

describe('glossary', () => {
  it('finds idioms and false cognates', () => {
    expect(findExpressions('That was a piece of cake!').map(({ english }) => english)).toEqual(['piece of cake'])
    expect(findWordEntry('actually', 'I actually liked it')?.notTo).toBe('atualmente')
    expect(findWordEntry('cake', 'a piece of cake')?.english).toBe('piece of cake')
  })
})

describe('pose descriptions', () => {
  it('describe lips and tongue for each phoneme', async () => {
    const { describePose } = await import('@/utils/mouthPoses')
    expect(describePose('P')).toContain('lábios fechados')
    expect(describePose('TH')).toContain('ponta da língua entre os dentes')
    expect(describePose('UW')).toContain('lábios bem arredondados, para a frente')
    CMU_PHONES.forEach((symbol) => expect(describePose(symbol).length).toBeGreaterThan(0))
  })
})
