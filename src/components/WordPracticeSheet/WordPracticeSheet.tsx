import { useEffect, useState } from 'react'

import AttemptHistory from '@/components/AttemptHistory/AttemptHistory'
import Icon from '@/components/Icon/Icon'
import MouthDiagram from '@/components/MouthDiagram/MouthDiagram'
import PracticeControls from '@/components/PracticeControls/PracticeControls'
import ScoreRing from '@/components/ScoreRing/ScoreRing'
import SyllablePicker from '@/components/SyllablePicker/SyllablePicker'
import useHumanRecording from '@/hooks/UseHumanRecording'
import useOwnVoicePlayback from '@/hooks/UseOwnVoicePlayback'
import usePracticeSession from '@/hooks/UsePracticeSession'
import { resolveVoiceSource, type default as usePronouncer } from '@/hooks/UsePronouncer'
import useReferenceAfterAttempt from '@/hooks/UseReferenceAfterAttempt'
import type useSpeechRecognition from '@/hooks/UseSpeechRecognition'
import { useWordSense } from '@/hooks/UseTranslation'
import type { PronouncingDictionary } from '@/services/dictionary'
import type { DictionaryWord, ScoredPhone } from '@/types/pronunciation'
import { phoneToIpa, STRESS_MARK } from '@/utils/arpabet'
import { describeWord, syllableToIpa } from '@/utils/describeWord'
import { findWordEntry } from '@/utils/expressions'
import styles from './WordPracticeSheet.module.css'

interface WordPracticeSheetProps {
  word: DictionaryWord
  /** Position of the word in the phrase, for its meaning in context */
  wordIndex: number
  phrase: string
  phraseWords: string[]
  dictionary: PronouncingDictionary
  recognition: ReturnType<typeof useSpeechRecognition>
  pronouncer: ReturnType<typeof usePronouncer>
  useNeural: boolean
  translatorReady: boolean
  rate: number
  onRateChange: (rate: number) => void
  onClose: () => void
}

const WordMeaning = ({
  word,
  wordIndex,
  phrase,
  phraseWords,
  translatorReady,
}: Pick<WordPracticeSheetProps, 'word' | 'wordIndex' | 'phrase' | 'phraseWords' | 'translatorReady'>) => {
  const entry = findWordEntry(word.text, phrase)
  const sense = useWordSense(phraseWords, wordIndex, translatorReady && !entry)

  if (entry?.kind === 'expression') {
    return (
      <p className={styles.meaning}>
        Faz parte de <strong>{entry.english}</strong>: {entry.meaning}
      </p>
    )
  }
  if (entry) {
    return (
      <p className={styles.meaning}>
        <strong>{entry.meaning}</strong> · falso cognato, não significa “{entry.notTo}”
      </p>
    )
  }
  if (!sense) return null
  if (sense.sense) {
    return (
      <p className={styles.meaning}>
        Nesta frase: <strong lang="pt-BR">{sense.sense}</strong>
      </p>
    )
  }
  return (
    <p className={styles.meaning}>
      Frase: <span lang="pt-BR">{sense.phraseTranslation}</span>
    </p>
  )
}

const WordPracticeSheet = ({
  word,
  wordIndex,
  phrase,
  phraseWords,
  dictionary,
  recognition,
  pronouncer,
  useNeural,
  translatorReady,
  rate,
  onRateChange,
  onClose,
}: WordPracticeSheetProps) => {
  const [message, setMessage] = useState<string | null>(null)
  const [selectedSyllable, setSelectedSyllable] = useState<number | null>(null)
  const [selectedPhone, setSelectedPhone] = useState<number | null>(null)
  const [playingSyllable, setPlayingSyllable] = useState<number | null>(null)
  const recording = useHumanRecording(word.key)
  const session = usePracticeSession({ targetText: word.text, dictionary, listen: recognition.listen })
  const ownVoice = useOwnVoicePlayback(session.latest)
  const wordScore = session.latest?.result.words[0] ?? null
  const reference = wordScore?.reference.length ? wordScore.reference : word.variants[0]
  const { syllables, written } = describeWord(word.text, reference)
  const voiceSource = resolveVoiceSource(word.text, [word], recording, useNeural)

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  const handlePlaySyllable = async (index: number) => {
    setSelectedSyllable(index)
    setSelectedPhone(null)
    if (playingSyllable === index) {
      pronouncer.stop()
      setPlayingSyllable(null)
      return
    }
    setPlayingSyllable(index)
    await pronouncer.pronounceSyllable(syllables[index].phones, rate, useNeural)
    setPlayingSyllable((current) => (current === index ? null : current))
  }

  const handleSelectPhone = (index: number) => {
    pronouncer.stop()
    setPlayingSyllable(null)
    setSelectedPhone(index)
  }

  const handleListen = () => {
    setPlayingSyllable(null)
    setSelectedPhone(null)
    if (pronouncer.isPlaying) return pronouncer.stop()
    pronouncer.pronounce({ text: word.text, words: [word], rate, recording, useNeural })
  }

  const expectReference = useReferenceAfterAttempt(session.latest, ownVoice.isRevealed, () =>
    pronouncer.pronounce({ text: word.text, words: [word], rate, recording, useNeural }),
  )

  const handleRepeat = async () => {
    if (recognition.isListening) return recognition.stop()
    setMessage(null)
    pronouncer.stop()
    pronouncer.unlockAudio()
    expectReference(true)
    const heardSomething = await session.evaluate()
    if (heardSomething) return
    expectReference(false)
    setMessage('Não consegui entender. Tente de novo.')
  }

  const activeSyllable = playingSyllable ?? selectedSyllable
  const mouthLabel =
    playingSyllable !== null
      ? (written?.[playingSyllable] ?? `/${syllableToIpa(syllables[playingSyllable])}/`)
      : word.text
  const idleSymbol =
    activeSyllable !== null && selectedPhone !== null
      ? (syllables[activeSyllable]?.phones[selectedPhone]?.symbol ?? null)
      : (reference[0]?.symbol ?? null)

  const showScore = session.latest && ownVoice.isRevealed && wordScore?.score != null
  let phoneIndex = 0
  const statusOf = (): ScoredPhone['status'] | undefined =>
    showScore ? wordScore?.phones[phoneIndex++]?.status : undefined

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <section
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label={`Praticar ${word.text}`}
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className={styles.close} onClick={onClose} aria-label="Fechar">
          <Icon name="close" />
        </button>

        <header className={styles.header}>
          <h2 className={styles.word}>
            {written
              ? written.map((part, index) => (
                  <span key={index} className={syllables[index].stress === 1 ? styles.stressed : undefined}>
                    {part}
                  </span>
                ))
              : word.text}
          </h2>
          <p className={styles.ipa}>
            /
            {syllables.map((syllable, index) => (
              <span key={index} className={styles.syllable}>
                {STRESS_MARK[syllable.stress]}
                {syllable.phones.map((phone, i) => (
                  <span key={i} className={styles[statusOf() ?? 'neutral']}>
                    {phoneToIpa(phone)}
                  </span>
                ))}
              </span>
            ))}
            /
          </p>
          <p className={styles.hint}>
            {syllables.length} {syllables.length === 1 ? 'sílaba' : 'sílabas'} · tônica em destaque
            {word.variants.length > 1 && ` · ${word.variants.length} pronúncias aceitas no CMUdict`}
          </p>
          <WordMeaning
            word={word}
            wordIndex={wordIndex}
            phrase={phrase}
            phraseWords={phraseWords}
            translatorReady={translatorReady}
          />
        </header>

        <SyllablePicker
          syllables={syllables}
          written={written}
          selectedSyllable={selectedSyllable}
          selectedPhone={selectedPhone}
          playingSyllable={playingSyllable}
          onPlaySyllable={handlePlaySyllable}
          onSelectPhone={handleSelectPhone}
          canVoiceSyllables={useNeural}
        />

        <div className={styles.mouth}>
          <MouthDiagram size="large" playback={pronouncer.playback} words={[mouthLabel]} idleSymbol={idleSymbol} />
        </div>

        {session.latest && !ownVoice.isRevealed && (
          <div className={styles.score}>
            <p className={styles.heard}>{ownVoice.isPlayingOwn ? 'Ouça como você falou…' : 'Preparando a nota…'}</p>
            <button type="button" className={styles.textButton} onClick={ownVoice.skip}>
              Ver nota
            </button>
          </div>
        )}

        {showScore && session.latest && wordScore?.score != null && (
          <div className={styles.score}>
            <ScoreRing score={wordScore.score} size={96} />
            <div>
              <p className={styles.heard}>Ouvimos “{session.latest.result.heardText}”</p>
              {wordScore.phones.some(({ status }) => status !== 'correct') && (
                <p className={styles.legend}>
                  <span className={styles.substituted}>trocado</span>
                  <span className={styles.missing}>ausente</span>
                </p>
              )}
              {session.latest.recordingUrl && (
                <button type="button" className={styles.textButton} onClick={ownVoice.replay}>
                  <Icon name="play" size={16} /> Ouvir minha voz
                </button>
              )}
            </div>
          </div>
        )}

        {(message || recognition.error) && <p className={styles.error}>{recognition.error ?? message}</p>}

        <PracticeControls
          size="large"
          onListen={handleListen}
          onRepeat={handleRepeat}
          isPlaying={pronouncer.isPlaying}
          isPreparing={pronouncer.isLoading}
          isRecording={recognition.isListening}
          canRecord={recognition.isSupported}
          disabled={false}
          rate={rate}
          onRateChange={onRateChange}
          voiceSource={voiceSource}
        />

        {recording && voiceSource === 'human' && (
          <p className={styles.credit}>
            Áudio:{' '}
            <a href={recording.filePageUrl} target="_blank" rel="noreferrer">
              {recording.fileName}
            </a>{' '}
            (Wikimedia Commons, licença livre)
          </p>
        )}

        <AttemptHistory attempts={session.attempts} />
      </section>
    </div>
  )
}

export default WordPracticeSheet
