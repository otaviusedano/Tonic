import Icon from '@/components/Icon/Icon'
import useVoiceRepair, { type RepairState } from '@/hooks/UseVoiceRepair'
import styles from './VoiceRepair.module.css'

const MESSAGES: Record<RepairState, string> = {
  idle: '',
  repairing: 'Reiniciando a voz…',
  done: 'Voz pronta. Pode tocar em Ouvir',
  failed: 'A voz neural não voltou. Verifique a internet e tente de novo; por enquanto toca a clássica',
}

const HINT = 'A voz não tocou? Reinicia o motor de voz'

const VoiceRepair = () => {
  const { state, isNeeded, repair } = useVoiceRepair()
  const isRepairing = state === 'repairing'

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        data-needed={isNeeded}
        data-repairing={isRepairing}
        onClick={repair}
        disabled={isRepairing}
        aria-label="Reparar voz"
        title={HINT}
      >
        <Icon name={state === 'done' ? 'check' : 'refresh'} size={18} />
        <span>Reparar voz</span>
      </button>
      <p className={styles.message} role="status">
        {MESSAGES[state]}
      </p>
    </div>
  )
}

export default VoiceRepair
