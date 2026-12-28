/**
 * Picks the sense of one word inside a phrase from machine translations.
 * The phrase is translated five times, each time with the word wrapped in a
 * different pair of markers. A sense is accepted only if it also appears in
 * the translation of the plain phrase; otherwise the caller falls back to
 * showing the phrase translation.
 */
export const MARKERS: [string, string][] = [
  ['[', ']'],
  ['«', '»'],
  ['"', '"'],
  ['{', '}'],
  ['<', '>'],
]

export const markWord = (words: string[], index: number, [open, close]: [string, string]) =>
  words.map((word, i) => (i === index ? `${open}${word}${close}` : word)).join(' ')

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const extractMarked = (translation: string, [open, close]: [string, string]) => {
  const match = translation.match(new RegExp(`${escapeRegExp(open)}([^${escapeRegExp(close)}]{1,60})${escapeRegExp(close)}`))
  return match ? match[1].trim() : null
}

export const normalizeSense = (text: string) =>
  text
    .toLocaleLowerCase('pt-BR')
    .replace(/[.,!?;:"“”«»()[\]{}<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

const containsPhrase = (haystack: string, needle: string) =>
  new RegExp(`(^|[^\\p{L}])${escapeRegExp(needle)}($|[^\\p{L}])`, 'u').test(haystack)

/** Most frequent candidate that the plain phrase translation also contains, or null. */
export const pickContextSense = (candidates: (string | null)[], phraseTranslation: string) => {
  const reference = normalizeSense(phraseTranslation)
  const votes = new Map<string, number>()
  candidates.forEach((candidate) => {
    if (!candidate) return
    const sense = normalizeSense(candidate)
    if (sense && containsPhrase(reference, sense)) votes.set(sense, (votes.get(sense) ?? 0) + 1)
  })
  const [best] = [...votes.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
  return best ? best[0] : null
}
