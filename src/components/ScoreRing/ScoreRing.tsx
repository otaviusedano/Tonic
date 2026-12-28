import { scoreTone } from '@/utils/scoreTone'
import styles from './ScoreRing.module.css'

interface ScoreRingProps {
  score: number
  size?: number
}

const STROKE = 10

const ScoreRing = ({ score, size = 132 }: ScoreRingProps) => {
  const radius = (size - STROKE) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - score / 100)

  return (
    <div className={`${styles.ring} ${styles[scoreTone(score)]}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className={styles.track} cx={size / 2} cy={size / 2} r={radius} strokeWidth={STROKE} />
        <circle
          className={styles.value}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={STROKE}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className={styles.label}>
        <strong>{score}</strong>%
      </span>
    </div>
  )
}

export default ScoreRing
