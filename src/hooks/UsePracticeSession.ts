import { useCallback, useMemo, useState } from 'react'

import { toDictionaryWords, type PronouncingDictionary } from '@/services/dictionary'
import { recordSavedScore } from '@/services/savedPhrases'
import type { SpeechAlternative } from '@/types/speech'
import type { Attempt, DictionaryWord } from '@/types/pronunciation'
import { addApostrophes } from '@/utils/contractions'
import { scorePronunciation } from '@/utils/scorePronunciation'
import { canRecordWhileListening, reportNothingHeard } from '@/utils/micSharing'
import { normalizePhrase, tokenize } from '@/utils/tokenize'
import useVoiceRecorder from './UseVoiceRecorder'

interface UsePracticeSessionParams {
  targetText: string
  dictionary: PronouncingDictionary | null
  listen: () => Promise<SpeechAlternative | null>
}

interface UsePracticeSessionReturn {
  targetWords: DictionaryWord[]
  attempts: Attempt[]
  latest: Attempt | null
  previous: Attempt | null
  best: number
  /** Records the learner, scores the attempt and stores it. Returns false when nothing was heard. */
  evaluate: () => Promise<boolean>
}

const usePracticeSession = ({ targetText, dictionary, listen }: UsePracticeSessionParams): UsePracticeSessionReturn => {
  const [attemptsByTarget, setAttemptsByTarget] = useState<Record<string, Attempt[]>>({})
  const recorder = useVoiceRecorder()
  const targetKey = normalizePhrase(targetText)

  const targetWords = useMemo(
    () => (dictionary ? toDictionaryWords(dictionary, tokenize(targetText)) : []),
    [dictionary, targetText],
  )

  const attempts = attemptsByTarget[targetKey] ?? []

  const evaluate = useCallback(async () => {
    if (!dictionary || targetWords.length === 0) return false
    const isRecording = canRecordWhileListening() ? recorder.start() : Promise.resolve(false)
    const heard = await listen()
    const recordingUrl = (await isRecording) ? await recorder.stop() : null
    if (!heard) {
      if (recordingUrl) {
        URL.revokeObjectURL(recordingUrl)
        reportNothingHeard()
      }
      return false
    }

    const heardText = addApostrophes(heard.transcript.trim())
    const result = scorePronunciation({
      target: targetWords,
      heard: toDictionaryWords(dictionary, tokenize(heardText)),
      heardText,
      confidence: Number.isFinite(heard.confidence) && heard.confidence > 0 ? heard.confidence : null,
    })

    const attempt: Attempt = { id: crypto.randomUUID(), target: targetKey, createdAt: Date.now(), result, recordingUrl }
    recordSavedScore(targetText, result.overall)
    setAttemptsByTarget((current) => ({ ...current, [targetKey]: [...(current[targetKey] ?? []), attempt] }))
    return true
  }, [dictionary, listen, recorder, targetKey, targetText, targetWords])

  return {
    targetWords,
    attempts,
    latest: attempts.at(-1) ?? null,
    previous: attempts.at(-2) ?? null,
    best: attempts.reduce((max, { result }) => Math.max(max, result.overall), 0),
    evaluate,
  }
}

export default usePracticeSession
