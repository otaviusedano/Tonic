import type { useTranslatorState } from '@/hooks/UseTranslation'
import { LOCAL_TRANSLATOR_MB } from '@/services/localTranslator'
import type { GlossaryEntry } from '@/utils/expressions'
import styles from './TranslationNote.module.css'

interface TranslationNoteProps {
  translator: ReturnType<typeof useTranslatorState>
  translation: string | null
  expressions: GlossaryEntry[]
}

const TranslationNote = ({ translator, translation, expressions }: TranslationNoteProps) => {
  const { state, progress, backend, enable } = translator
  const download =
    backend === 'local' ? `baixa cerca de ${LOCAL_TRANSLATOR_MB} MB uma vez e traduz neste computador` : 'baixa o pacote de idioma uma vez'
  let line: React.ReactNode = null

  if (state === 'available' && translation) line = <span lang="pt-BR">{translation}</span>
  if (state === 'downloadable')
    line = (
      <button type="button" className={styles.link} onClick={enable}>
        Ativar tradução para português ({download})
      </button>
    )
  if (state === 'downloading') line = `Baixando o pacote de tradução… ${Math.round(progress * 100)}%`
  if (state === 'error')
    line = (
      <>
        Não deu para baixar a tradução.{' '}
        <button type="button" className={styles.link} onClick={enable}>
          Tentar de novo
        </button>
      </>
    )

  if (!line && expressions.length === 0) return null

  return (
    <div className={styles.note}>
      {line && <p className={styles.line}>{line}</p>}
      {expressions.map(({ english, meaning }) => (
        <p key={english} className={styles.expression}>
          <strong>{english}</strong> = {meaning} <span>(expressão)</span>
        </p>
      ))}
    </div>
  )
}

export default TranslationNote
