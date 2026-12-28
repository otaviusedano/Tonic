import { useCallback, useEffect, useRef, useState } from 'react'

import type { HumanRecording } from '@/services/commonsAudio'
import { synthesizePhonemes } from '@/services/neuralVoice'
import type { DictionaryWord } from '@/types/pronunciation'
import {
  buildKokoroInput,
  durationsToTimeline,
  isKokoroCompatible,
  KOKORO_SAMPLE_RATE,
  type PhraseItem,
  type TimedPhone,
} from '@/utils/kokoroPhonemes'
import { toPhraseItems } from '@/utils/phraseItems'
import { alignWordStart, estimateTimeline, SILENT_DEMO_PHONE_MS } from '@/utils/timeline'
import type { Phone } from '@/types/pronunciation'
import useSpeechSynthesis from './UseSpeechSynthesis'

export type VoiceSource = 'neural' | 'human' | 'synthetic'

export interface Playback {
  timeline: TimedPhone[]
  /** performance.now() at the moment the timeline's 0 ms is heard */
  startedAt: number
  /** true when phone timing is estimated, false when it comes from the neural model */
  isEstimated: boolean
  source: VoiceSource
}

interface PronounceOptions {
  text: string
  words: DictionaryWord[]
  rate: number
  /** Used when the neural voice cannot speak; may still be loading */
  recording: HumanRecording | null | Promise<HumanRecording | null>
  useNeural: boolean
}

/** Kokoro phoneme string for a word, phrase or syllable, or null when the neural voice cannot say it. */
export const toNeuralPhonemes = (items: PhraseItem[] | null) => {
  if (!items) return null
  const input = buildKokoroInput(items)
  return isKokoroCompatible(input) ? input.phonemes : null
}

/** Picks the voice that will be used for a request, without playing anything. */
export const resolveVoiceSource = (
  text: string,
  words: DictionaryWord[],
  recording: HumanRecording | null,
  useNeural: boolean,
): VoiceSource => {
  if (useNeural && toNeuralPhonemes(toPhraseItems(text, words))) return 'neural'
  return recording ? 'human' : 'synthetic'
}

const firstPronunciations = (words: DictionaryWord[]) => words.map(({ variants }) => variants[0] ?? [])

/**
 * Speaks a word or phrase with the neural voice (Kokoro, phone timing from
 * the model), a US human recording (single words) or the system's en-US voice,
 * and exposes a phone timeline for the mouth animation.
 */
const usePronouncer = () => {
  const synthesis = useSpeechSynthesis()
  const [playback, setPlayback] = useState<Playback | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const contextRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const requestRef = useRef(0)
  const { cancel: cancelSynthesis, speak } = synthesis

  const stop = useCallback(() => {
    requestRef.current++
    audioRef.current?.pause()
    try {
      sourceRef.current?.stop()
    } catch {
      // already stopped
    }
    sourceRef.current = null
    cancelSynthesis()
    setIsLoading(false)
    setPlayback(null)
  }, [cancelSynthesis])

  useEffect(() => () => stop(), [stop])

  /** Safari only lets audio start if the context is resumed during the tap, before any await. */
  const unlockAudio = useCallback(() => {
    contextRef.current ??= new AudioContext()
    contextRef.current.resume().catch(() => undefined)
  }, [])

  const playNeural = (request: number, text: string, words: DictionaryWord[], rate: number) => {
    const items = toPhraseItems(text, words)
    return items ? playNeuralItems(request, items, rate) : Promise.resolve(false)
  }

  const playNeuralItems = async (request: number, items: PhraseItem[], rate: number) => {
    const input = buildKokoroInput(items)
    if (!isKokoroCompatible(input)) return false

    setIsLoading(true)
    const { waveform, durations } = await synthesizePhonemes(input.phonemes, rate)
    setIsLoading(false)
    if (request !== requestRef.current) return true

    contextRef.current ??= new AudioContext()
    const context = contextRef.current
    await context.resume()
    const buffer = context.createBuffer(1, waveform.length, KOKORO_SAMPLE_RATE)
    buffer.copyToChannel(new Float32Array(waveform), 0)
    const source = context.createBufferSource()
    source.buffer = buffer
    source.connect(context.destination)
    sourceRef.current = source

    const symbols = items.flatMap(({ pronunciation }) => (pronunciation ? [pronunciation.map(({ symbol }) => symbol)] : []))
    const timeline = durationsToTimeline(input, durations, symbols, waveform.length)

    await new Promise<void>((resolve) => {
      source.onended = () => resolve()
      source.start()
      setPlayback({ timeline, startedAt: performance.now(), isEstimated: false, source: 'neural' })
    })
    return true
  }

  const playRecording = (request: number, recording: HumanRecording, words: DictionaryWord[], rate: number) =>
    new Promise<boolean>((resolve) => {
      const audio = new Audio()
      audio.crossOrigin = 'anonymous'
      audio.src = recording.audioUrl
      audio.playbackRate = rate
      audio.preservesPitch = true
      audioRef.current = audio
      audio.onplaying = () => {
        if (request !== requestRef.current) return
        const totalMs = (audio.duration * 1000) / rate
        setPlayback({
          timeline: estimateTimeline(firstPronunciations(words), Number.isFinite(totalMs) ? totalMs : undefined, rate),
          startedAt: performance.now(),
          isEstimated: true,
          source: 'human',
        })
      }
      audio.onended = () => resolve(true)
      audio.onerror = () => resolve(false)
      audio.play().catch(() => resolve(false))
    })

  const playSynthetic = async (request: number, text: string, words: DictionaryWord[], rate: number) => {
    const wordStarts = [...text.matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)*/g)].map((match) => match.index ?? 0)
    let timeline = estimateTimeline(firstPronunciations(words), undefined, rate)
    let startedAt = 0

    await speak(text, rate, {
      onStart: () => {
        if (request !== requestRef.current) return
        startedAt = performance.now()
        setPlayback({ timeline, startedAt, isEstimated: true, source: 'synthetic' })
      },
      onBoundary: (charIndex) => {
        if (request !== requestRef.current || !startedAt) return
        const wordIndex = wordStarts.findIndex((start, i) => charIndex >= start && (wordStarts[i + 1] ?? Infinity) > charIndex)
        if (wordIndex < 0) return
        timeline = alignWordStart(timeline, wordIndex, performance.now() - startedAt)
        setPlayback({ timeline, startedAt, isEstimated: true, source: 'synthetic' })
      },
    })
  }

  const pronounce = async ({ text, words, rate, recording, useNeural }: PronounceOptions) => {
    stop()
    if (useNeural) unlockAudio()
    const request = requestRef.current
    try {
      if (useNeural && (await playNeural(request, text, words, rate))) {
        if (request === requestRef.current) setPlayback(null)
        return
      }
    } catch {
      setIsLoading(false)
      // Neural voice failed for this request: fall back to the classic voice
    }
    const human = await recording
    if (request !== requestRef.current) return
    if (!(human && (await playRecording(request, human, words, rate)))) {
      if (request === requestRef.current) await playSynthetic(request, text, words, rate)
    }
    if (request === requestRef.current) setPlayback(null)
  }

  /**
   * Plays one syllable. The neural voice speaks its CMUdict phonemes; without
   * it there is no way to voice a bare syllable, so the mouth moves silently.
   * Resolves with whether audio was played.
   */
  const pronounceSyllable = async (phones: Phone[], rate: number, useNeural: boolean) => {
    stop()
    if (useNeural) unlockAudio()
    const request = requestRef.current
    let played = false
    try {
      played = useNeural && (await playNeuralItems(request, [{ pronunciation: phones }], rate))
    } catch {
      setIsLoading(false)
    }
    if (!played && request === requestRef.current) {
      const timeline = estimateTimeline([phones], (phones.length * SILENT_DEMO_PHONE_MS) / rate)
      setPlayback({ timeline, startedAt: performance.now(), isEstimated: true, source: 'synthetic' })
      await new Promise((resolve) => setTimeout(resolve, timeline.at(-1)?.endMs ?? 0))
    }
    if (request === requestRef.current) setPlayback(null)
    return played
  }

  return {
    pronounce,
    pronounceSyllable,
    stop,
    unlockAudio,
    playback,
    isLoading,
    isPlaying: playback !== null || isLoading || synthesis.isSpeaking,
    synthesis,
  }
}

export default usePronouncer
