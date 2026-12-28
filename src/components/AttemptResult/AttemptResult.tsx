import Icon from '@/components/Icon/Icon'
import ScoreRing from '@/components/ScoreRing/ScoreRing'
import type { Attempt } from '@/types/pronunciation'
import styles from './AttemptResult.module.css'

interface AttemptResultProps {
  attempt: Attempt
  previous: Attempt | null
  attemptNumber: number
  best: number
  isPlayingOwn: boolean
  isRevealed: boolean
  onReplayOwn: () => void
  onSkip: () => void
}

const AttemptResult = ({
  attempt,
  previous,
  attemptNumber,
  best,
  isPlayingOwn,
  isRevealed,
  onReplayOwn,
  onSkip,
}: AttemptResultProps) => {
  const { result } = attempt

  if (!isRevealed) {
    return (
      <section className={`${styles.result} ${styles.listening}`} aria-live="polite">
        <span className={styles.wave} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <div className={styles.details}>
          <p className={styles.caption}>Sua gravação</p>
          <p className={styles.heard}>{isPlayingOwn ? 'Ouça como você falou…' : 'Preparando a nota…'}</p>
        </div>
        <button type="button" className={styles.skip} onClick={onSkip}>
          Ver nota
        </button>
      </section>
    )
  }

  const delta = previous ? result.overall - previous.result.overall : null

  return (
    <section className={styles.result} aria-live="polite">
      <ScoreRing score={result.overall} />
      <div className={styles.details}>
        <p className={styles.caption}>Proximidade com a pronúncia de referência (EUA)</p>
        <p className={styles.heard}>
          <span>Ouvimos</span>“{result.heardText}”
        </p>
        <ul className={styles.stats}>
          <li>Tentativa {attemptNumber}</li>
          <li>Melhor {best}%</li>
          {delta !== null && (
            <li className={delta >= 0 ? styles.up : styles.down}>
              {delta >= 0 ? '+' : ''}
              {delta} vs. anterior
            </li>
          )}
        </ul>
        {attempt.recordingUrl && (
          <button type="button" className={styles.replay} onClick={onReplayOwn} disabled={isPlayingOwn}>
            <Icon name="play" size={16} /> Ouvir minha voz
          </button>
        )}
        {result.unscoredWords.length > 0 && (
          <p className={styles.warning}>Fora da nota (sem dados no CMUdict): {result.unscoredWords.join(', ')}</p>
        )}
      </div>
    </section>
  )
}

export default AttemptResult
