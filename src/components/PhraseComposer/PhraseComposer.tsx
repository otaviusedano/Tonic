import { useLayoutEffect, useRef, type ChangeEvent } from 'react'

import Icon from '@/components/Icon/Icon'
import { addApostrophes, findApostrophes } from '@/utils/contractions'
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

const PhraseComposer = ({ value, onChange, onDictate, isDictating, canDictate, isSaved, onSave }: PhraseComposerProps) => {
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const caretRef = useRef<number | null>(null)

  // Setting the text moves the caret to the end; put it back where the learner was typing
  useLayoutEffect(() => {
    if (caretRef.current === null) return
    inputRef.current?.setSelectionRange(caretRef.current, caretRef.current)
    caretRef.current = null
  }, [value])

  const handleChange = ({ target, nativeEvent }: ChangeEvent<HTMLTextAreaElement>) => {
    const typed = target.value
    const isComposing = (nativeEvent as InputEvent).isComposing
    // While deleting, the learner may be removing an apostrophe on purpose
    if (isComposing || typed.length <= value.length) return onChange(typed)

    const { text, insertedAt } = findApostrophes(typed, { isTyping: true })
    if (text === typed || text.length > MAX_LENGTH) return onChange(typed)
    const caret = target.selectionStart
    caretRef.current = caret + insertedAt.filter((position) => position < caret).length
    onChange(text)
  }

  /** The last word is only finished when the learner leaves the field. */
  const handleBlur = () => {
    const text = addApostrophes(value)
    if (text !== value && text.length <= MAX_LENGTH) onChange(text)
  }

  return (
    <section className={styles.composer}>
      <label htmlFor="phrase" className={styles.label}>
        Digite ou fale uma palavra ou frase em inglês
      </label>
      <div className={styles.field}>
        <textarea
          ref={inputRef}
          id="phrase"
          className={styles.input}
          value={value}
          maxLength={MAX_LENGTH}
          rows={2}
          placeholder="ex.: I thought about it"
          onChange={handleChange}
          onBlur={handleBlur}
        />
        <div className={styles.toolbar}>
          <span className={styles.counter}>
            {value.length}/{MAX_LENGTH}
          </span>
          <button type="button" className={styles.save} onClick={onSave} disabled={!value.trim() || isSaved}>
            <Icon name={isSaved ? 'check' : 'bookmark'} size={18} />
            {isSaved ? 'Salvo' : 'Salvar'}
          </button>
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
      </div>
    </section>
  )
}

export default PhraseComposer
