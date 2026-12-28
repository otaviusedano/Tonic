import type { VoiceMode } from '@/hooks/UseNeuralVoice'
import type { NeuralStatus } from '@/services/neuralVoice'
import styles from './VoiceToggle.module.css'

interface VoiceToggleProps {
  mode: VoiceMode
  status: NeuralStatus
  onChange: (mode: VoiceMode) => void
}

const MB = 1024 * 1024

const describeStatus = (mode: VoiceMode, status: NeuralStatus) => {
  if (mode === 'classic') return 'Gravação humana (palavras) ou voz en-US do sistema'
  if (status.state === 'ready') return 'Kokoro · voz americana af_heart, no seu navegador'
  if (status.state === 'error') return 'A voz neural parou; tocando a clássica. Toque em Reparar voz, no topo da página'
  // The small settings files come first; a percentage of those would say 100% too early
  if (status.state === 'loading' && status.total > MB) {
    const percent = Math.round((status.loaded / status.total) * 100)
    return `Baixando a voz neural… ${percent}% (${Math.round(status.loaded / MB)} de ${Math.round(status.total / MB)} MB). Enquanto isso, toca a clássica`
  }
  return 'Preparando a voz neural… Enquanto isso, toca a clássica'
}

const VoiceToggle = ({ mode, status, onChange }: VoiceToggleProps) => {
  const isLoading = mode === 'neural' && status.state === 'loading'
  const percent = status.state === 'loading' && status.total > MB ? (status.loaded / status.total) * 100 : 0

  return (
    <div className={styles.toggle}>
      <div className={styles.options} role="radiogroup" aria-label="Voz de referência">
        {(['neural', 'classic'] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={mode === option}
            className={mode === option ? styles.active : styles.option}
            onClick={() => onChange(option)}
          >
            {option === 'neural' ? 'Voz neural' : 'Voz clássica'}
          </button>
        ))}
      </div>
      <p className={styles.status}>{describeStatus(mode, status)}</p>
      {isLoading && (
        <div className={styles.bar} role="progressbar" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${percent}%` }} />
        </div>
      )}
    </div>
  )
}

export default VoiceToggle
