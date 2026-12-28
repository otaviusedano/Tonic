import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import Icon from '@/components/Icon/Icon'
import PlaybackRatePicker from '@/components/PlaybackRatePicker/PlaybackRatePicker'
import useDictionary from '@/hooks/UseDictionary'
import useNeuralPrefetch from '@/hooks/UseNeuralPrefetch'
import useNeuralVoice from '@/hooks/UseNeuralVoice'
import usePronouncer from '@/hooks/UsePronouncer'
import useSavedPhrases from '@/hooks/UseSavedPhrases'
import { usePhraseTranslation, useTranslatorState } from '@/hooks/UseTranslation'
import { toDictionaryWords } from '@/services/dictionary'
import { removePhrase, type SavedPhrase } from '@/services/savedPhrases'
import { toPhraseItems } from '@/utils/phraseItems'
import { scoreTone } from '@/utils/scoreTone'
import { tokenize } from '@/utils/tokenize'
import styles from './SavedPhrases.module.css'

/** Cards at the top of the list whose audio is prepared ahead, so Ouvir plays at once. */
const MAX_PREFETCHED_CARDS = 10
const DEFAULT_RATE = 1

const formatDate = (timestamp: number) =>
  new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(timestamp)

const formatDateTime = (timestamp: number) =>
  new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(
    timestamp,
  )

const ScoreValue = ({ label, score }: { label: string; score: number | null }) => (
  <span className={styles.score}>
    <small>{label}</small>
    <strong className={score === null ? styles.empty : styles[scoreTone(score)]}>
      {score === null ? '—' : `${score}%`}
    </strong>
  </span>
)

interface SavedCardProps {
  phrase: SavedPhrase
  isPlaying: boolean
  canPlay: boolean
  onPlay: () => void
  rate: number
  onRateChange: (rate: number) => void
  translatorReady: boolean
}

const SavedCard = ({ phrase, isPlaying, canPlay, onPlay, rate, onRateChange, translatorReady }: SavedCardProps) => {
  const navigate = useNavigate()
  const [showHistory, setShowHistory] = useState(false)
  const history = phrase.history ?? []
  const translation = usePhraseTranslation(phrase.text, translatorReady)

  return (
    <li className={styles.card}>
      <div className={styles.body}>
        <div>
          <p className={styles.text}>{phrase.text}</p>
          {translation && (
            <p className={styles.translation} lang="pt-BR">
              {translation}
            </p>
          )}
        </div>

        <div className={styles.meta}>
          <ScoreValue label="Última" score={phrase.lastScore} />
          <ScoreValue label="Melhor" score={phrase.bestScore} />
          <span className={styles.score}>
            <small>Repetições</small>
            <strong>{history.length}</strong>
          </span>
          {history.length > 1 && (
            <span className={styles.bars} aria-hidden="true">
              {history.slice(-20).map(({ score, at }) => (
                <i key={at} className={styles[scoreTone(score)]} style={{ height: `${Math.max(score, 6)}%` }} />
              ))}
            </span>
          )}
        </div>

        <div className={styles.actions}>
          <button type="button" className={styles.play} onClick={onPlay} disabled={!canPlay}>
            <Icon name={isPlaying ? 'stop' : 'speaker'} size={18} />
            {isPlaying ? 'Parar' : 'Ouvir'}
          </button>
          <PlaybackRatePicker rate={rate} onChange={onRateChange} />
          <button
            type="button"
            className={styles.practice}
            onClick={() => navigate(`/?frase=${encodeURIComponent(phrase.text)}`)}
          >
            <Icon name="mic" size={18} /> Praticar de novo
          </button>
          {history.length > 0 && (
            <button
              type="button"
              className={styles.link}
              onClick={() => setShowHistory((current) => !current)}
              aria-expanded={showHistory}
            >
              {showHistory ? 'Esconder notas' : 'Ver notas'}
            </button>
          )}
          <button
            type="button"
            className={styles.remove}
            onClick={() => removePhrase(phrase.id)}
            aria-label={`Remover “${phrase.text}” dos salvos`}
          >
            <Icon name="trash" size={18} />
          </button>
        </div>

        {showHistory && (
          <ol className={styles.history}>
            {history.map(({ score, at }, index) => (
              <li key={at}>
                <span>Repetição {index + 1}</span>
                <strong className={styles[scoreTone(score)]}>{score}%</strong>
                <time>{formatDateTime(at)}</time>
              </li>
            ))}
          </ol>
        )}

        <span className={styles.date}>salvo em {formatDate(phrase.savedAt)}</span>
      </div>
    </li>
  )
}

const SavedPhrases = () => {
  const phrases = useSavedPhrases()
  const { dictionary } = useDictionary()
  const voice = useNeuralVoice()
  const pronouncer = usePronouncer()
  const translator = useTranslatorState()
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [rates, setRates] = useState<Record<string, number>>({})
  const rateOf = (id: string) => rates[id] ?? DEFAULT_RATE

  const prefetchRequests = useMemo(
    () =>
      dictionary
        ? phrases.slice(0, MAX_PREFETCHED_CARDS).map(({ id, text }) => ({
            items: toPhraseItems(text, toDictionaryWords(dictionary, tokenize(text))),
            rate: rates[id] ?? DEFAULT_RATE,
          }))
        : [],
    [dictionary, phrases, rates],
  )
  useNeuralPrefetch(prefetchRequests, voice.isNeuralActive)

  const handlePlay = async (phrase: SavedPhrase) => {
    if (!dictionary) return
    if (playingId === phrase.id) {
      pronouncer.stop()
      setPlayingId(null)
      return
    }
    setPlayingId(phrase.id)
    await pronouncer.pronounce({
      text: phrase.text,
      words: toDictionaryWords(dictionary, tokenize(phrase.text)),
      rate: rateOf(phrase.id),
      recording: null,
      useNeural: voice.isNeuralActive,
    })
    setPlayingId((current) => (current === phrase.id ? null : current))
  }

  return (
    <main className={styles.page}>
      <header className={styles.intro}>
        <h1>Salvos</h1>
        <p>Palavras e frases que você guardou. Cada repetição entra no histórico de notas do card.</p>
      </header>

      {phrases.length === 0 ? (
        <section className={styles.emptyState}>
          <Icon name="bookmark" size={32} />
          <p>Nada salvo ainda. Na prática livre, digite uma palavra ou frase e toque em Salvar.</p>
          <Link to="/" className={styles.cta}>
            Ir para a prática livre
          </Link>
        </section>
      ) : (
        <div className={styles.board}>
          <ul className={styles.list}>
            {phrases.map((phrase) => (
              <SavedCard
                key={phrase.id}
                phrase={phrase}
                isPlaying={playingId === phrase.id && pronouncer.isPlaying}
                canPlay={dictionary !== null}
                onPlay={() => handlePlay(phrase)}
                rate={rateOf(phrase.id)}
                onRateChange={(rate) => setRates((current) => ({ ...current, [phrase.id]: rate }))}
                translatorReady={translator.state === 'available'}
              />
            ))}
          </ul>
          <Link to="/" className={styles.more}>
            <Icon name="mic" size={28} />
            <strong>Praticar uma frase nova</strong>
            <span>Toque em Salvar para ela entrar aqui.</span>
          </Link>
        </div>
      )}

      <p className={styles.storage}>
        Ficam guardados só neste navegador e não passam para outros aparelhos. Sua gravação de voz nunca é salva.
      </p>
    </main>
  )
}

export default SavedPhrases
