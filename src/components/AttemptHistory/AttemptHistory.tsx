import Icon from '@/components/Icon/Icon'
import type { Attempt } from '@/types/pronunciation'
import { scoreTone } from '@/utils/scoreTone'
import styles from './AttemptHistory.module.css'

interface AttemptHistoryProps {
  attempts: Attempt[]
}

const formatTime = (timestamp: number) =>
  new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(timestamp)

const AttemptHistory = ({ attempts }: AttemptHistoryProps) => {
  if (attempts.length < 2) return null

  return (
    <section className={styles.history}>
      <h2 className={styles.title}>
        <Icon name="trend" size={18} /> Sua evolução
      </h2>
      <div className={styles.bars} aria-hidden="true">
        {attempts.map(({ id, result }) => (
          <span
            key={id}
            className={`${styles.bar} ${styles[scoreTone(result.overall)]}`}
            style={{ height: `${Math.max(result.overall, 4)}%` }}
          />
        ))}
      </div>
      <ol className={styles.list} reversed>
        {[...attempts].reverse().map(({ id, createdAt, result }) => (
          <li key={id}>
            <span className={styles[scoreTone(result.overall)]}>{result.overall}%</span>
            <em>“{result.heardText}”</em>
            <time>{formatTime(createdAt)}</time>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default AttemptHistory
