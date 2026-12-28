/** Contractions whose spelling without the apostrophe is not another common word. */
const ALWAYS = [
  "I'm", "I've",
  "you're", "you've", "you'll", "you'd",
  "he's", "she's", "it'll", "it'd",
  "we've", "they're", "they've", "they'll", "they'd",
  "that's", "that'll", "that'd", "there's", "there'll", "here's",
  "what's", "what're", "what'll", "who's", "who'll", "who'd", "where's", "when's", "how's", "why's",
  "don't", "doesn't", "didn't", "isn't", "aren't", "wasn't", "weren't", "ain't",
  "haven't", "hasn't", "hadn't", "can't", "won't", "couldn't", "wouldn't", "shouldn't", "mustn't", "needn't",
  "could've", "would've", "should've", "might've", "must've",
  "y'all", "o'clock", "ma'am",
]

const VERBS_AFTER_WILL =
  'be see go have get do need take meet talk call make find try start never always probably let give tell show come leave stay help think know ask pay wait bring send buy eat drink keep look win lose'
const WORDS_AFTER_WOULD = 'like love rather be say prefer go have never want do hate appreciate better'
const WORDS_AFTER_WE_ARE =
  'going not here ready late done just almost still so very happy sorry coming leaving having getting looking working trying waiting moving'
const WORDS_AFTER_IT_IS =
  'a an the not been going getting just so too very really pretty quite my your his her our their me you him us them ok okay fine good bad great nice cool hard easy important possible impossible true time late early hot cold raining snowing sunny windy here there over always never still already about because all in on at for up down like what who where why how that'

const toSet = (words: string) => new Set(words.split(' '))

interface ContextRule {
  contraction: string
  /** Only at the start of a sentence, where the other word rarely shows up */
  startsSentence: boolean
  /** The next word must be one of these; null accepts any word */
  next: Set<string> | null
}

/** Spellings that are also English words ("its", "were", "ill"): the neighbors decide. */
const BY_CONTEXT: ContextRule[] = [
  { contraction: "it's", startsSentence: false, next: toSet(WORDS_AFTER_IT_IS) },
  { contraction: "let's", startsSentence: true, next: null },
  { contraction: "I'll", startsSentence: true, next: toSet(VERBS_AFTER_WILL) },
  { contraction: "we'll", startsSentence: true, next: toSet(VERBS_AFTER_WILL) },
  { contraction: "he'll", startsSentence: true, next: toSet(VERBS_AFTER_WILL) },
  { contraction: "she'll", startsSentence: true, next: toSet(VERBS_AFTER_WILL) },
  { contraction: "I'd", startsSentence: true, next: toSet(WORDS_AFTER_WOULD) },
  { contraction: "we'd", startsSentence: true, next: toSet(WORDS_AFTER_WOULD) },
  { contraction: "she'd", startsSentence: true, next: toSet(WORDS_AFTER_WOULD) },
  { contraction: "we're", startsSentence: true, next: toSet(WORDS_AFTER_WE_ARE) },
]

const bareSpelling = (contraction: string) => contraction.replace("'", '').toLowerCase()

const alwaysBySpelling = new Map(ALWAYS.map((contraction) => [bareSpelling(contraction), contraction]))
const contextBySpelling = new Map(BY_CONTEXT.map((rule) => [bareSpelling(rule.contraction), rule]))

const WORD_PATTERN = /[A-Za-z]+(?:['’][A-Za-z]+)*/g
const SENTENCE_START = /(?:^|[.!?,;:\n]|\b(?:and|but|so|then|because|think|maybe|ok|okay|yes|no))\s*$/i

const matchCase = (contraction: string, typed: string) => {
  if (typed.length > 1 && typed === typed.toUpperCase()) return contraction.toUpperCase()
  return /^[A-Z]/.test(typed) ? contraction[0].toUpperCase() + contraction.slice(1) : contraction
}

interface ApostropheOptions {
  /** Leaves the last word alone while it may still be growing ("im" → "important") */
  isTyping?: boolean
}

export interface ApostropheResult {
  text: string
  /** Positions in the original text where an apostrophe went in */
  insertedAt: number[]
}

export const findApostrophes = (text: string, { isTyping = false }: ApostropheOptions = {}): ApostropheResult => {
  const words = [...text.matchAll(WORD_PATTERN)]
  const insertedAt: number[] = []

  const contractionFor = (index: number) => {
    const typed = words[index][0].toLowerCase()
    const always = alwaysBySpelling.get(typed)
    if (always) return always

    const rule = contextBySpelling.get(typed)
    const next = words[index + 1]
    if (!rule || !next) return null
    const isNextGrowing = isTyping && next.index + next[0].length === text.length
    if (isNextGrowing || !/^\s+$/.test(text.slice(words[index].index + typed.length, next.index))) return null
    if (rule.startsSentence && !SENTENCE_START.test(text.slice(0, words[index].index))) return null
    return !rule.next || rule.next.has(next[0].toLowerCase()) ? rule.contraction : null
  }

  const fixed = words.reduceRight((current, { 0: typed, index: start }, index) => {
    const end = start + typed.length
    if (isTyping && end === text.length) return current
    const contraction = contractionFor(index)
    if (!contraction) return current
    insertedAt.unshift(start + contraction.indexOf("'"))
    return current.slice(0, start) + matchCase(contraction, typed) + current.slice(end)
  }, text)

  return { text: fixed, insertedAt }
}

/** Writes the apostrophes left out of English contractions: "Im" → "I'm", "dont" → "don't". */
export const addApostrophes = (text: string) => findApostrophes(text).text
