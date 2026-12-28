/// <reference lib="webworker" />
import { env, pipeline, type ProgressInfo, type TranslationPipeline } from '@huggingface/transformers'

import type { TranslatorWorkerRequest, TranslatorWorkerResponse } from './localTranslator.types'

/** Marian model from Helsinki-NLP (OPUS-MT), English to Romance languages; the tag picks Brazilian Portuguese. */
const MODEL_ID = 'Xenova/opus-mt-en-ROMANCE'
const TARGET_TAG = '>>pt_BR<<'

env.allowLocalModels = false

/** pipeline() overloads every task, which is too much for the type checker; only translation is used here. */
type TranslationLoader = (
  task: 'translation',
  model: string,
  options: { dtype: 'q8'; device: 'wasm'; progress_callback: (info: ProgressInfo) => void },
) => Promise<TranslationPipeline>
const loadPipeline = pipeline as unknown as TranslationLoader

let translatorPromise: Promise<TranslationPipeline> | null = null
let queue = Promise.resolve()
const fileProgress = new Map<string, { loaded: number; total: number }>()

const post = (message: TranslatorWorkerResponse) => self.postMessage(message)

const reportProgress = (info: ProgressInfo) => {
  if (info.status !== 'progress') return
  fileProgress.set(info.file, { loaded: info.loaded, total: info.total })
  let loaded = 0
  let total = 0
  fileProgress.forEach((file) => {
    loaded += file.loaded
    total += file.total
  })
  post({ type: 'progress', loaded, total })
}

const loadTranslator = () => {
  translatorPromise ??= loadPipeline('translation', MODEL_ID, {
    dtype: 'q8',
    device: 'wasm',
    progress_callback: reportProgress,
  }).catch((error: unknown) => {
    translatorPromise = null
    throw error
  })
  return translatorPromise
}

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error))

const translate = async (id: number, text: string) => {
  const translator = await loadTranslator()
  const output = (await translator(`${TARGET_TAG} ${text}`)) as { translation_text: string }[]
  post({ type: 'translation', id, text: output[0]?.translation_text ?? '' })
}

self.onmessage = ({ data }: MessageEvent<TranslatorWorkerRequest>) => {
  if (data.type === 'load') {
    loadTranslator()
      .then(() => post({ type: 'ready' }))
      .catch((error: unknown) => post({ type: 'error', id: null, message: errorMessage(error) }))
    return
  }
  // One translation at a time: the model session does not run calls in parallel
  queue = queue
    .then(() => translate(data.id, data.text))
    .catch((error: unknown) => post({ type: 'error', id: data.id, message: errorMessage(error) }))
}
