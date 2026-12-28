/** Chrome / Edge built-in Translator API (on-device). */
export type TranslatorAvailability = 'unavailable' | 'downloadable' | 'downloading' | 'available'

export interface TranslatorLanguages {
  sourceLanguage: string
  targetLanguage: string
}

export interface DownloadProgressEvent extends Event {
  loaded: number
}

export interface TranslatorMonitor {
  addEventListener: (type: 'downloadprogress', listener: (event: DownloadProgressEvent) => void) => void
}

export interface BuiltInTranslator {
  translate: (text: string) => Promise<string>
  destroy: () => void
}

export interface TranslatorFactory {
  availability: (languages: TranslatorLanguages) => Promise<TranslatorAvailability>
  create: (
    options: TranslatorLanguages & { monitor?: (monitor: TranslatorMonitor) => void },
  ) => Promise<BuiltInTranslator>
}
