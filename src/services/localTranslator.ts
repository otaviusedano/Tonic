import type { BuiltInTranslator } from '@/types/translator'
import type { TranslatorWorkerRequest, TranslatorWorkerResponse } from './localTranslator.types'
import { readJson, writeJson } from './storage'

/** Encoder and decoder of the 8-bit model plus the tokenizer. */
export const LOCAL_TRANSLATOR_MB = 115

/** Set once the model has been downloaded, so later visits load it from the browser cache without asking. */
const ENABLED_KEY = 'tonic.local-translator'

interface PendingTranslation {
  resolve: (text: string) => void
  reject: (error: Error) => void
}

let worker: Worker | null = null
let nextId = 1
let loadPromise: Promise<BuiltInTranslator> | null = null
let settleLoad: { resolve: () => void; reject: (error: Error) => void } | null = null
let onProgress: ((fraction: number) => void) | undefined
const pending = new Map<number, PendingTranslation>()

const handleMessage = ({ data }: MessageEvent<TranslatorWorkerResponse>) => {
  if (data.type === 'progress') {
    // Files start one after another, so the running total alone would reach 100% too early
    const expected = Math.max(data.total, LOCAL_TRANSLATOR_MB * 1_000_000)
    onProgress?.(Math.min(data.loaded / expected, 1))
    return
  }
  if (data.type === 'ready') return settleLoad?.resolve()
  if (data.type === 'translation') {
    pending.get(data.id)?.resolve(data.text)
    pending.delete(data.id)
    return
  }
  if (data.id === null) return settleLoad?.reject(new Error(data.message))
  pending.get(data.id)?.reject(new Error(data.message))
  pending.delete(data.id)
}

const send = (message: TranslatorWorkerRequest) => {
  if (!worker) {
    worker = new Worker(new URL('./localTranslator.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = handleMessage
  }
  worker.postMessage(message)
}

const translateLocally = (text: string) =>
  new Promise<string>((resolve, reject) => {
    const id = nextId++
    pending.set(id, { resolve, reject })
    send({ type: 'translate', id, text })
  })

export const isLocalTranslatorEnabled = () => readJson(ENABLED_KEY, false)

/** Downloads (first time) or loads from cache the in-browser English to Portuguese model. */
export const loadLocalTranslator = (progress?: (fraction: number) => void) => {
  if (progress) onProgress = progress
  loadPromise ??= new Promise<void>((resolve, reject) => {
    settleLoad = { resolve, reject }
    send({ type: 'load' })
  })
    .then(() => {
      writeJson(ENABLED_KEY, true)
      return { translate: translateLocally, destroy: () => undefined }
    })
    .catch((error: unknown) => {
      loadPromise = null
      throw error
    })
  return loadPromise
}
