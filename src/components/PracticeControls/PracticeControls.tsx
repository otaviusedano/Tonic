import Icon from '@/components/Icon/Icon'
import PlaybackRatePicker from '@/components/PlaybackRatePicker/PlaybackRatePicker'
import type { VoiceSource } from '@/hooks/UsePronouncer'
import styles from './PracticeControls.module.css'

const VOICE_LABELS: Record<VoiceSource, string> = {
  neural: 'voz neural · EUA',
  human: 'gravação humana · EUA',
  synthetic: 'voz en-US do sistema',
}

interface PracticeControlsProps {
  onListen: () => void
  onRepeat: () => void
  isPlaying: boolean
  /** The neural voice is still generating the audio */
  isPreparing: boolean
  isRecording: boolean
  canRecord: boolean
  disabled: boolean
  rate: number
  onRateChange: (rate: number) => void
  voiceSource: VoiceSource
  size?: 'regular' | 'large'
}

const PracticeControls = ({
  onListen,
  onRepeat,
  isPlaying,
  isPreparing,
  isRecording,
  canRecord,
  disabled,
  rate,
  onRateChange,
  voiceSource,
  size = 'regular',
}: PracticeControlsProps) => (
  <div className={`${styles.controls} ${styles[size]}`}>
    <div className={styles.buttons}>
      <button type="button" className={styles.listen} onClick={onListen} disabled={disabled || isRecording}>
        <Icon name={isPlaying ? 'stop' : 'speaker'} size={22} />
        <span>
          {isPlaying ? 'Parar' : 'Ouvir'}
          <small>{isPreparing ? 'preparando a voz…' : VOICE_LABELS[voiceSource]}</small>
        </span>
      </button>
      <button
        type="button"
        className={`${styles.repeat} ${isRecording ? styles.recording : ''}`}
        onClick={onRepeat}
        disabled={disabled || !canRecord}
      >
        <Icon name={isRecording ? 'stop' : 'mic'} size={22} />
        <span>
          {isRecording ? 'Ouvindo…' : 'Repetir'}
          <small>{isRecording ? 'toque para encerrar' : 'gravar e avaliar'}</small>
        </span>
      </button>
    </div>
    <PlaybackRatePicker rate={rate} onChange={onRateChange} className={styles.rates} />
  </div>
)

export default PracticeControls
