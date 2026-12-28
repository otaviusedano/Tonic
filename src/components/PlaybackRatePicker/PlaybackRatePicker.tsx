import { PLAYBACK_RATES } from './playbackRates'
import styles from './PlaybackRatePicker.module.css'

interface PlaybackRatePickerProps {
  rate: number
  onChange: (rate: number) => void
  className?: string
}

const PlaybackRatePicker = ({ rate, onChange, className = '' }: PlaybackRatePickerProps) => (
  <div className={`${styles.rates} ${className}`} role="radiogroup" aria-label="Velocidade">
    {PLAYBACK_RATES.map(({ value, label }) => (
      <button
        key={value}
        type="button"
        role="radio"
        aria-checked={rate === value}
        className={rate === value ? styles.rateActive : styles.rate}
        onClick={() => onChange(value)}
      >
        {label}
      </button>
    ))}
  </div>
)

export default PlaybackRatePicker
