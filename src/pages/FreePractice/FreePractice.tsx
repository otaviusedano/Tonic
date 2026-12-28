import { useCallback, useDeferredValue, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import AttemptHistory from '@/components/AttemptHistory/AttemptHistory'
import AttemptResult from '@/components/AttemptResult/AttemptResult'
import MethodNote from '@/components/MethodNote/MethodNote'
import MouthDiagram from '@/components/MouthDiagram/MouthDiagram'
import PhraseComposer from '@/components/PhraseComposer/PhraseComposer'
import { PLAYBACK_RATES } from '@/components/PlaybackRatePicker/playbackRates'
import PracticeControls from '@/components/PracticeControls/PracticeControls'
import TranslationNote from '@/components/TranslationNote/TranslationNote'
import VoiceToggle from '@/components/VoiceToggle/VoiceToggle'
import WordCard from '@/components/WordCard/WordCard'
import WordPracticeSheet from '@/components/WordPracticeSheet/WordPracticeSheet'
import useDictionary from '@/hooks/UseDictionary'
import useHumanRecording from '@/hooks/UseHumanRecording'
import useNeuralPrefetch from '@/hooks/UseNeuralPrefetch'
import useNeuralVoice from '@/hooks/UseNeuralVoice'
import useOwnVoicePlayback from '@/hooks/UseOwnVoicePlayback'
import usePracticeSession from '@/hooks/UsePracticeSession'
import usePronouncer, { resolveVoiceSource } from '@/hooks/UsePronouncer'
import useSavedPhrases from '@/hooks/UseSavedPhrases'
import useSpeechRecognition from '@/hooks/UseSpeechRecognition'
import { usePhraseTranslation, useTranslatorState, useWordTranslations } from '@/hooks/UseTranslation'
import { savePhrase } from '@/services/savedPhrases'
import { findExpressions, findWordEntry } from '@/utils/expressions'
import { normalizePhrase } from '@/utils/tokenize'
import styles from './FreePractice.module.css'

/** Words of the phrase whose audio is prepared ahead, so tapping one plays at once. */
const MAX_PREFETCHED_WORDS = 10

const FreePractice = () => {
  const [searchParams] = useSearchParams()
  const [phrase, setPhrase] = useState(() => searchParams.get('frase') ?? '')
  const [rate, setRate] = useState(1)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [isDictating, setIsDictating] = useState(false)

  const deferredPhrase = useDeferredValue(phrase)
  const { dictionary, isLoading, error: dictionaryError } = useDictionary()
  const recognition = useSpeechRecognition()
  const pronouncer = usePronouncer()
  const voice = useNeuralVoice()
  const translator = useTranslatorState()
  const savedPhrases = useSavedPhrases()
  const session = usePracticeSession({ targetText: deferredPhrase, dictionary, listen: recognition.listen })
  const ownVoice = useOwnVoicePlayback(session.latest)

  const { targetWords, latest } = session
  const phraseWords = useMemo(() => targetWords.map(({ text }) => text), [targetWords])
  const singleWord = targetWords.length === 1 ? targetWords[0].key : null
  const recording = useHumanRecording(singleWord)
  const hasScorableWords = targetWords.some(({ variants }) => variants.length > 0)
  const isTranslatorReady = translator.state === 'available'
  const translation = usePhraseTranslation(deferredPhrase, isTranslatorReady)
  const wordTranslations = useWordTranslations(phraseWords, isTranslatorReady)
  const expressions = useMemo(() => findExpressions(deferredPhrase), [deferredPhrase])
  const voiceSource = resolveVoiceSource(deferredPhrase, targetWords, recording, voice.isNeuralActive)
  const phraseKey = normalizePhrase(deferredPhrase)
  const isSaved = savedPhrases.some(({ text }) => normalizePhrase(text) === phraseKey)
  const selectedWord = selectedIndex !== null ? targetWords[selectedIndex] : null

  // Phrase at the chosen speed first, then each word, then the phrase at the other speeds
  const prefetchRequests = useMemo(
    () => [
      { text: deferredPhrase, words: targetWords, rate },
      ...targetWords.slice(0, MAX_PREFETCHED_WORDS).map((word) => ({ text: word.text, words: [word], rate })),
      ...PLAYBACK_RATES.filter(({ value }) => value !== rate).map(({ value }) => ({
        text: deferredPhrase,
        words: targetWords,
        rate: value,
      })),
    ],
    [deferredPhrase, targetWords, rate],
  )
  useNeuralPrefetch(prefetchRequests, voice.isNeuralActive)

  /** False cognates use the glossary, which knows what machine translation gets wrong. */
  const glossOf = (text: string) => {
    const entry = findWordEntry(text, deferredPhrase)
    return entry?.kind === 'false-cognate' ? entry.meaning : (wordTranslations[text] ?? null)
  }

  const handleDictate = async () => {
    if (recognition.isListening) return recognition.stop()
    setMessage(null)
    setIsDictating(true)
    const heard = await recognition.listen()
    setIsDictating(false)
    if (heard) setPhrase(heard.transcript.trim())
  }

  const handleListen = () => {
    if (pronouncer.isPlaying) return pronouncer.stop()
    pronouncer.pronounce({
      text: deferredPhrase,
      words: targetWords,
      rate,
      recording,
      useNeural: voice.isNeuralActive,
    })
  }

  const handleRepeat = async () => {
    if (recognition.isListening) return recognition.stop()
    setMessage(null)
    pronouncer.stop()
    const heardSomething = await session.evaluate()
    if (!heardSomething) setMessage('Não consegui entender. Tente de novo.')
  }

  const handleSave = () =>
    savePhrase(
      deferredPhrase,
      session.attempts.map(({ result, createdAt }) => ({ score: result.overall, at: createdAt })),
    )

  const closeSheet = useCallback(() => {
    recognition.stop()
    pronouncer.stop()
    setSelectedIndex(null)
  }, [recognition, pronouncer])

  const scoreOf = (index: number) => latest?.result.words[index]
  const isRecordingPhrase = recognition.isListening && !isDictating && selectedIndex === null
  const feedback = recognition.error ?? message ?? dictionaryError

  return (
    <main className={styles.page}>
      <header className={styles.intro}>
        <h1>Prática livre</h1>
        <p>Escreva ou fale qualquer palavra ou frase, ouça a pronúncia americana e repita até chegar perto de 100%.</p>
        <VoiceToggle mode={voice.mode} status={voice.status} onChange={voice.setMode} />
      </header>

      <PhraseComposer
        value={phrase}
        onChange={setPhrase}
        onDictate={handleDictate}
        isDictating={isDictating && recognition.isListening}
        canDictate={recognition.isSupported}
        isSaved={isSaved}
        onSave={handleSave}
      />

      {!recognition.isSupported && (
        <p className={styles.notice}>
          Este navegador não oferece reconhecimento de voz. Use Chrome, Edge ou Safari para gravar e receber a nota.
        </p>
      )}

      {isLoading && <p className={styles.loading}>Carregando dicionário de pronúncia…</p>}

      {targetWords.length > 0 && (
        <section className={styles.breakdown} aria-label="Sílabas e fonemas">
          <div className={styles.sectionHead}>
            <h2>Sílabas</h2>
            <span>Toque numa palavra para treiná-la sozinha</span>
          </div>
          <div className={styles.words}>
            {targetWords.map((word, index) => {
              const wordScore = ownVoice.isRevealed ? scoreOf(index) : undefined
              return (
                <WordCard
                  key={`${word.key}-${index}`}
                  word={word}
                  reference={wordScore?.reference}
                  score={wordScore?.score}
                  translation={glossOf(word.text)}
                  onSelect={() => setSelectedIndex(index)}
                />
              )
            })}
          </div>
          <TranslationNote
            translator={translator}
            translation={targetWords.length > 1 ? translation : null}
            expressions={expressions}
          />
        </section>
      )}

      {hasScorableWords && (
        <MouthDiagram
          playback={selectedWord ? null : pronouncer.playback}
          words={phraseWords}
          idleSymbol={null}
        />
      )}

      {latest && (
        <AttemptResult
          attempt={latest}
          previous={session.previous}
          attemptNumber={session.attempts.length}
          best={session.best}
          isPlayingOwn={ownVoice.isPlayingOwn}
          isRevealed={ownVoice.isRevealed}
          onReplayOwn={ownVoice.replay}
          onSkip={ownVoice.skip}
        />
      )}

      <AttemptHistory attempts={ownVoice.isRevealed ? session.attempts : session.attempts.slice(0, -1)} />

      <MethodNote />

      <footer className={styles.dock}>
        <div className={styles.dockInner}>
          {feedback && (
            <p className={styles.error} role="alert">
              {feedback}
            </p>
          )}
          <PracticeControls
            onListen={handleListen}
            onRepeat={handleRepeat}
            isPlaying={pronouncer.isPlaying && selectedIndex === null}
            isRecording={isRecordingPhrase}
            canRecord={recognition.isSupported}
            disabled={!hasScorableWords || isDictating}
            rate={rate}
            onRateChange={setRate}
            voiceSource={voiceSource}
          />
          {voiceSource === 'synthetic' && pronouncer.synthesis.voices.length > 1 && (
            <label className={styles.voice}>
              Voz en-US
              <select
                value={pronouncer.synthesis.voice?.name ?? ''}
                onChange={(event) => pronouncer.synthesis.setVoiceName(event.target.value)}
              >
                {pronouncer.synthesis.voices.map(({ name }) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      </footer>

      {selectedWord && selectedIndex !== null && dictionary && (
        <WordPracticeSheet
          word={selectedWord}
          wordIndex={selectedIndex}
          phrase={deferredPhrase}
          phraseWords={phraseWords}
          dictionary={dictionary}
          recognition={recognition}
          pronouncer={pronouncer}
          useNeural={voice.isNeuralActive}
          translatorReady={isTranslatorReady}
          rate={rate}
          onRateChange={setRate}
          onClose={closeSheet}
        />
      )}
    </main>
  )
}

export default FreePractice
