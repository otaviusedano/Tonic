import Icon from '@/components/Icon/Icon'
import styles from './PhraseComposer.module.css'

interface PhraseComposerProps {
  value: string
  onChange: (value: string) => void
  onDictate: () => void
  isDictating: boolean
  canDictate: boolean
  isSaved: boolean
  onSave: () => void
}

const MAX_LENGTH = 160

const PhraseComposer = ({ value, onChange, onDictate, isDictating, canDictate, isSaved, onSave }: PhraseComposerProps) => (
  <section className={styles.composer}>
    <label htmlFor="phrase" className={styles.label}>
      Digite ou fale uma palavra ou frase em inglês
    </label>
    <div className={styles.field}>
      <textarea
        id="phrase"
        className={styles.input}
        value={value}
        maxLength={MAX_LENGTH}
        rows={2}
        placeholder="ex.: I thought about it"
        onChange={(event) => onChange(event.target.value)}
      />
      <button
        type="button"
        className={`${styles.dictate} ${isDictating ? styles.listening : ''}`}
        onClick={onDictate}
        disabled={!canDictate}
        aria-label={isDictating ? 'Parar de ouvir' : 'Falar a frase'}
        title={canDictate ? 'Falar a frase' : 'Seu navegador não tem reconhecimento de voz'}
      >
        <Icon name={isDictating ? 'stop' : 'mic'} />
      </button>
    </div>
    <div className={styles.footer}>
      <button type="button" className={styles.save} onClick={onSave} disabled={!value.trim() || isSaved}>
        <Icon name={isSaved ? 'check' : 'bookmark'} size={18} />
        {isSaved ? 'Salvo' : 'Salvar'}
      </button>
      <span className={styles.counter}>
        {value.length}/{MAX_LENGTH}
      </span>
    </div>
  </section>
)

export default PhraseComposer
