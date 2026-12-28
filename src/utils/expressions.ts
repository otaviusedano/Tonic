/**
 * Glossary for what machine translation tends to get wrong for Brazilian
 * learners: false cognates (single words) and idioms / phrasal verbs whose
 * meaning is not the sum of their words. Meanings follow standard
 * English–Portuguese dictionary senses.
 */
export interface GlossaryEntry {
  /** Lower-case English form */
  english: string
  meaning: string
  kind: 'false-cognate' | 'expression'
  /** For false cognates: the look-alike Portuguese word it does NOT mean */
  notTo?: string
}

export const GLOSSARY: GlossaryEntry[] = [
  { english: 'actually', meaning: 'na verdade', kind: 'false-cognate', notTo: 'atualmente' },
  { english: 'actual', meaning: 'real, verdadeiro', kind: 'false-cognate', notTo: 'atual' },
  { english: 'pretend', meaning: 'fingir', kind: 'false-cognate', notTo: 'pretender' },
  { english: 'push', meaning: 'empurrar', kind: 'false-cognate', notTo: 'puxar' },
  { english: 'library', meaning: 'biblioteca', kind: 'false-cognate', notTo: 'livraria' },
  { english: 'parents', meaning: 'pais (pai e mãe)', kind: 'false-cognate', notTo: 'parentes' },
  { english: 'college', meaning: 'faculdade', kind: 'false-cognate', notTo: 'colégio' },
  { english: 'exquisite', meaning: 'requintado, refinado', kind: 'false-cognate', notTo: 'esquisito' },
  { english: 'eventually', meaning: 'por fim, com o tempo', kind: 'false-cognate', notTo: 'eventualmente' },
  { english: 'realize', meaning: 'perceber, dar-se conta', kind: 'false-cognate', notTo: 'realizar' },
  { english: 'lunch', meaning: 'almoço', kind: 'false-cognate', notTo: 'lanche' },
  { english: 'novel', meaning: 'romance (livro)', kind: 'false-cognate', notTo: 'novela' },
  { english: 'costume', meaning: 'fantasia (roupa)', kind: 'false-cognate', notTo: 'costume' },
  { english: 'fabric', meaning: 'tecido', kind: 'false-cognate', notTo: 'fábrica' },
  { english: 'sensible', meaning: 'sensato', kind: 'false-cognate', notTo: 'sensível' },
  { english: 'prejudice', meaning: 'preconceito', kind: 'false-cognate', notTo: 'prejuízo' },
  { english: 'lecture', meaning: 'palestra, aula expositiva', kind: 'false-cognate', notTo: 'leitura' },
  { english: 'attend', meaning: 'comparecer, frequentar', kind: 'false-cognate', notTo: 'atender' },
  { english: 'assist', meaning: 'ajudar', kind: 'false-cognate', notTo: 'assistir' },
  { english: 'comprehensive', meaning: 'abrangente, completo', kind: 'false-cognate', notTo: 'compreensivo' },
  { english: 'support', meaning: 'apoiar, dar suporte', kind: 'false-cognate', notTo: 'suportar (aguentar)' },
  { english: 'notice', meaning: 'perceber, notar; aviso', kind: 'false-cognate', notTo: 'notícia' },
  { english: 'appointment', meaning: 'consulta, horário marcado', kind: 'false-cognate', notTo: 'apontamento' },
  { english: 'piece of cake', meaning: 'moleza, algo muito fácil', kind: 'expression' },
  { english: 'break a leg', meaning: 'boa sorte (dito antes de uma apresentação)', kind: 'expression' },
  { english: 'under the weather', meaning: 'indisposto, meio doente', kind: 'expression' },
  { english: 'call it a day', meaning: 'encerrar por hoje', kind: 'expression' },
  { english: 'once in a blue moon', meaning: 'muito raramente', kind: 'expression' },
  { english: 'hit the sack', meaning: 'ir dormir', kind: 'expression' },
  { english: 'cost an arm and a leg', meaning: 'custar os olhos da cara', kind: 'expression' },
  { english: 'spill the beans', meaning: 'contar um segredo', kind: 'expression' },
  { english: 'raining cats and dogs', meaning: 'chovendo muito', kind: 'expression' },
  { english: 'get the hang of', meaning: 'pegar o jeito de', kind: 'expression' },
  { english: 'by the way', meaning: 'aliás, a propósito', kind: 'expression' },
  { english: 'figure out', meaning: 'descobrir, entender', kind: 'expression' },
  { english: 'give up', meaning: 'desistir', kind: 'expression' },
  { english: 'look forward to', meaning: 'aguardar com expectativa', kind: 'expression' },
  { english: 'hang out', meaning: 'passar um tempo junto, sair', kind: 'expression' },
]

const normalize = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[^a-z' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `

/** Idioms and phrasal verbs present in the phrase. */
export const findExpressions = (phrase: string) => {
  const text = normalize(phrase)
  return GLOSSARY.filter(({ kind, english }) => kind === 'expression' && text.includes(` ${english} `))
}

/** Glossary sense of a word inside a phrase: an expression containing it wins over a false cognate. */
export const findWordEntry = (word: string, phrase: string) => {
  const key = word.toLowerCase()
  const expression = findExpressions(phrase).find(({ english }) => english.split(' ').includes(key))
  return expression ?? GLOSSARY.find(({ kind, english }) => kind === 'false-cognate' && english === key) ?? null
}
