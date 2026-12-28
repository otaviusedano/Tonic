import type { DictionaryWord, WordScore } from '@/types/pronunciation'
import { describeWord, syllableToIpa } from '@/utils/describeWord'
import { scoreTone } from '@/utils/scoreTone'
import styles from './WordCard.module.css'

interface WordCardProps {
  word: DictionaryWord
  /** CMUdict variant to show; defaults to the first one */
  reference?: WordScore['reference']
  score?: number | null
  /** Portuguese gloss of the word, shown small and muted */
  translation?: string | null
  onSelect: (word: DictionaryWord) => void
}

const WordCard = ({ word, reference, score, translation, onSelect }: WordCardProps) => {
  const pronunciation = reference?.length ? reference : word.variants[0]

  if (!pronunciation) {
    return (
      <div className={`${styles.card} ${styles.unknown}`}>
        <span className={styles.word}>{word.text}</span>
        {translation && (
          <span className={styles.gloss} lang="pt-BR">
            {translation}
          </span>
        )}
        <span className={styles.note}>sem dados no CMUdict</span>
      </div>
    )
  }

  const { syllables, written } = describeWord(word.text, pronunciation)
  const hasScore = typeof score === 'number'

  return (
    <button
      type="button"
      className={`${styles.card} ${hasScore ? styles[scoreTone(score)] : ''}`}
      onClick={() => onSelect(word)}
      aria-label={`Praticar a palavra ${word.text}`}
    >
      <span className={styles.word}>
        {written
          ? written.map((part, index) => (
              <span key={index} className={syllables[index].stress === 1 ? styles.stressed : undefined}>
                {part}
                {index < written.length - 1 && <span className={styles.dot}>·</span>}
              </span>
            ))
          : word.text}
      </span>
      <span className={styles.ipa}>/{syllables.map(syllableToIpa).join('.')}/</span>
      {translation && (
        <span className={styles.gloss} lang="pt-BR">
          {translation}
        </span>
      )}
      <span className={styles.meta}>
        {syllables.length} {syllables.length === 1 ? 'sílaba' : 'sílabas'}
        {hasScore && <strong className={styles.score}>{score}%</strong>}
      </span>
    </button>
  )
}

export default WordCard
