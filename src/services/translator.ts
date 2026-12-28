import type { BuiltInTranslator, TranslatorAvailability, TranslatorFactory } from '@/types/translator'
import { isLocalTranslatorEnabled, loadLocalTranslator } from './localTranslator'

const LANGUAGES = { sourceLanguage: 'en', targetLanguage: 'pt' }

/** Chrome / Edge translator when the browser has one, otherwise a model that runs in the page (Safari, WebKit, Firefox). */
export type TranslatorBackend = 'built-in' | 'local'

let backendPromise: Promise<TranslatorBackend> | null = null
let translatorPromise: Promise<BuiltInTranslator> | null = null
const cache = new Map<string, Promise<string>>()

/** Some Chromium builds expose the API but never answer; past this, the in-page model is used instead. */
const AVAILABILITY_TIMEOUT_MS = 3000

const getFactory = () => (globalThis as unknown as { Translator?: TranslatorFactory }).Translator ?? null

const getBuiltInAvailability = async (): Promise<TranslatorAvailability> => {
  const factory = getFactory()
  if (!factory) return 'unavailable'
  const timeout = new Promise<TranslatorAvailability>((resolve) =>
    setTimeout(() => resolve('unavailable'), AVAILABILITY_TIMEOUT_MS),
  )
  try {
    return await Promise.race([factory.availability(LANGUAGES), timeout])
  } catch {
    return 'unavailable'
  }
}

export const getTranslatorBackend = () => {
  backendPromise ??= getBuiltInAvailability().then((availability) =>
    availability === 'unavailable' ? 'local' : 'built-in',
  )
  return backendPromise
}

export const getTranslatorAvailability = async (): Promise<TranslatorAvailability> => {
  if ((await getTranslatorBackend()) === 'built-in') return getBuiltInAvailability()
  return isLocalTranslatorEnabled() ? 'available' : 'downloadable'
}

const createBuiltInTranslator = (onProgress?: (fraction: number) => void) => {
  const factory = getFactory()
  if (!factory) return Promise.reject(new Error('Translator API indisponível'))
  return factory.create({
    ...LANGUAGES,
    monitor: (monitor) => monitor.addEventListener('downloadprogress', (event) => onProgress?.(event.loaded)),
  })
}

/** Downloading the language pack needs a user gesture the first time. */
export const createTranslator = (onProgress?: (fraction: number) => void) => {
  translatorPromise ??= getTranslatorBackend()
    .then((backend) => (backend === 'built-in' ? createBuiltInTranslator(onProgress) : loadLocalTranslator(onProgress)))
    .catch((error: unknown) => {
      translatorPromise = null
      throw error
    })
  return translatorPromise
}

export const translate = (text: string) => {
  const key = text.trim()
  if (!cache.has(key)) {
    const request = createTranslator().then((translator) => translator.translate(key))
    request.catch(() => cache.delete(key))
    cache.set(key, request)
  }
  return cache.get(key) as Promise<string>
}
