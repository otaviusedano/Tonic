import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  BrowserSpeechRecognition,
  SpeechAlternative,
  SpeechRecognitionConstructor,
} from '@/types/speech'

/**
 * On a Mac, WebKit browsers other than Safari use Apple's speech service, which
 * refuses them while Dictation is off, even with the microphone allowed.
 */
const DICTATION_HELP =
  'O navegador bloqueou o reconhecimento de voz. No Mac, ligue o Ditado em Ajustes do Sistema → Teclado → Ditado e tente de novo.'

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Permissão do microfone negada. Libere o acesso nas configurações do navegador.',
  'service-not-allowed': DICTATION_HELP,
  'no-speech': 'Não detectei fala. Tente de novo, falando perto do microfone.',
  'audio-capture': 'Nenhum microfone encontrado.',
  network: 'O serviço de reconhecimento de voz do navegador está indisponível (sem conexão).',
  // WebKit reports a refusal by the speech service as "aborted"
  aborted: DICTATION_HELP,
}

const getRecognitionConstructor = (): SpeechRecognitionConstructor | null => {
  if (typeof window === 'undefined') return null
  const speechWindow = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null
}

interface UseSpeechRecognitionReturn {
  isSupported: boolean
  isListening: boolean
  error: string | null
  /** Resolves with the top recognition alternative, or null if nothing usable was heard */
  listen: () => Promise<SpeechAlternative | null>
  stop: () => void
}

const useSpeechRecognition = (): UseSpeechRecognitionReturn => {
  const [isListening, setIsListening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null)
  const RecognitionConstructor = getRecognitionConstructor()

  useEffect(() => () => recognitionRef.current?.abort(), [])

  const listen = useCallback(() => {
    if (!RecognitionConstructor) return Promise.resolve(null)
    recognitionRef.current?.abort()

    return new Promise<SpeechAlternative | null>((resolve) => {
      const recognition = new RecognitionConstructor()
      recognition.lang = 'en-US'
      recognition.continuous = false
      recognition.interimResults = false
      recognition.maxAlternatives = 1
      recognitionRef.current = recognition

      let best: SpeechAlternative | null = null

      recognition.onresult = (event) => {
        const alternative = event.results[0]?.[0]
        if (alternative?.transcript.trim()) best = alternative
      }
      recognition.onerror = (event) => {
        // Replaced by a newer attempt: aborted by this hook, not by the browser
        if (recognitionRef.current !== recognition) return
        setError(ERROR_MESSAGES[event.error] ?? `Erro no reconhecimento de voz (${event.error}).`)
      }
      recognition.onend = () => {
        if (recognitionRef.current === recognition) {
          setIsListening(false)
          recognitionRef.current = null
        }
        resolve(best)
      }

      setError(null)
      setIsListening(true)
      recognition.start()
    })
  }, [RecognitionConstructor])

  const stop = useCallback(() => recognitionRef.current?.stop(), [])

  return { isSupported: RecognitionConstructor !== null, isListening, error, listen, stop }
}

export default useSpeechRecognition
