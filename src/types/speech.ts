/** Minimal typing of the Web Speech API recognition interface (Chrome, Edge, Safari). */
export interface SpeechAlternative {
  transcript: string
  confidence: number
}

export interface SpeechResultEvent extends Event {
  results: ArrayLike<ArrayLike<SpeechAlternative> & { isFinal: boolean }>
}

export interface SpeechErrorEvent extends Event {
  error: string
}

export interface BrowserSpeechRecognition extends EventTarget {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((event: SpeechResultEvent) => void) | null
  onerror: ((event: SpeechErrorEvent) => void) | null
  onend: (() => void) | null
}

export type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition
