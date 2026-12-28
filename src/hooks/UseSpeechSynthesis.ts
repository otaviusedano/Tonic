import { useCallback, useEffect, useState } from 'react'

/** Voices that ship as higher-quality US English voices on common platforms */
const PREFERRED_VOICE_NAMES = ['Google US English', 'Samantha', 'Ava', 'Allison', 'Aaron', 'Microsoft Aria', 'Microsoft Jenny']

const isUsEnglish = (voice: SpeechSynthesisVoice) => voice.lang.replace('_', '-').toLowerCase() === 'en-us'

const rankVoice = (voice: SpeechSynthesisVoice) => {
  const preferred = PREFERRED_VOICE_NAMES.findIndex((name) => voice.name.includes(name))
  const quality = /natural|enhanced|premium|neural/i.test(voice.name) ? -100 : 0
  return quality + (preferred === -1 ? PREFERRED_VOICE_NAMES.length : preferred)
}

export interface SpeakCallbacks {
  onStart?: () => void
  /** Character index of the word the voice is starting (only some voices report it) */
  onBoundary?: (charIndex: number) => void
}

interface UseSpeechSynthesisReturn {
  isSupported: boolean
  voices: SpeechSynthesisVoice[]
  voice: SpeechSynthesisVoice | null
  setVoiceName: (name: string) => void
  isSpeaking: boolean
  speak: (text: string, rate: number, callbacks?: SpeakCallbacks) => Promise<void>
  cancel: () => void
}

const useSpeechSynthesis = (): UseSpeechSynthesisReturn => {
  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [voiceName, setVoiceName] = useState<string | null>(null)
  const [isSpeaking, setIsSpeaking] = useState(false)

  useEffect(() => {
    if (!isSupported) return
    const loadVoices = () => {
      const usVoices = window.speechSynthesis.getVoices().filter(isUsEnglish)
      setVoices([...usVoices].sort((a, b) => rankVoice(a) - rankVoice(b)))
    }
    loadVoices()
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', loadVoices)
  }, [isSupported])

  const voice = voices.find(({ name }) => name === voiceName) ?? voices[0] ?? null

  const speak = useCallback(
    (text: string, rate: number, callbacks: SpeakCallbacks = {}) =>
      new Promise<void>((resolve) => {
        if (!isSupported) return resolve()
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.lang = 'en-US'
        utterance.rate = rate
        if (voice) utterance.voice = voice
        utterance.onstart = () => {
          setIsSpeaking(true)
          callbacks.onStart?.()
        }
        utterance.onboundary = (event) => {
          if (event.name === 'word') callbacks.onBoundary?.(event.charIndex)
        }
        utterance.onend = utterance.onerror = () => {
          setIsSpeaking(false)
          resolve()
        }
        window.speechSynthesis.speak(utterance)
      }),
    [isSupported, voice],
  )

  const cancel = useCallback(() => {
    if (isSupported) window.speechSynthesis.cancel()
    setIsSpeaking(false)
  }, [isSupported])

  return { isSupported, voices, voice, setVoiceName, isSpeaking, speak, cancel }
}

export default useSpeechSynthesis
