import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  BrowserSpeechRecognition,
  SpeechAlternative,
  SpeechRecognitionConstructor,
} from '@/types/speech'

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Permissão do microfone negada. Libere o acesso nas configurações do navegador.',
  'service-not-allowed': 'O navegador bloqueou o serviço de reconhecimento de voz.',
  'no-speech': 'Não detectei fala. Tente de novo, falando perto do microfone.',
  'audio-capture': 'Nenhum microfone encontrado.',
  network: 'O serviço de reconhecimento de voz do navegador está indisponível (sem conexão).',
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
        if (event.error === 'aborted') return
        setError(ERROR_MESSAGES[event.error] ?? `Erro no reconhecimento de voz (${event.error}).`)
      }
      recognition.onend = () => {
        setIsListening(false)
        recognitionRef.current = null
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
