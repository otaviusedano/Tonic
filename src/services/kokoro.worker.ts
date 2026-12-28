/// <reference lib="webworker" />
import {
  AutoTokenizer,
  env,
  StyleTextToSpeech2Model,
  Tensor,
  type PreTrainedTokenizer,
  type ProgressInfo,
} from '@huggingface/transformers'

import type { WorkerRequest, WorkerResponse } from './neuralVoice.types'

/** Same weights as onnx-community/Kokoro-82M-v1.0-ONNX, with a `durations` output per token. */
const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX-timestamped'
const VOICE_URL = (voice: string) =>
  `https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/${voice}.bin`
const STYLE_SIZE = 256
const MAX_STYLE_INDEX = 509

env.allowLocalModels = false

let modelPromise: Promise<{ model: StyleTextToSpeech2Model; tokenizer: PreTrainedTokenizer }> | null = null
const voices = new Map<string, Promise<Float32Array>>()
const fileProgress = new Map<string, { loaded: number; total: number }>()

const post = (message: WorkerResponse, transfer: Transferable[] = []) => self.postMessage(message, transfer)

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

const loadModel = () => {
  modelPromise ??= Promise.all([
    StyleTextToSpeech2Model.from_pretrained(MODEL_ID, {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: reportProgress,
    }),
    AutoTokenizer.from_pretrained(MODEL_ID, { progress_callback: reportProgress }),
  ]).then(([model, tokenizer]) => ({ model, tokenizer }))
  return modelPromise
}

/** Voice packs hold one 256-value style vector per input length; cached like the model files. */
const loadVoice = (voice: string) => {
  if (!voices.has(voice)) {
    const request = (async () => {
      const url = VOICE_URL(voice)
      const cache = await caches.open('tonic-kokoro-voices').catch(() => null)
      const cached = await cache?.match(url)
      const response = cached ?? (await fetch(url))
      if (!response.ok) throw new Error(`Voice ${voice} unavailable`)
      if (!cached) await cache?.put(url, response.clone()).catch(() => undefined)
      return new Float32Array(await response.arrayBuffer())
    })()
    voices.set(voice, request)
    request.catch(() => voices.delete(voice))
  }
  return voices.get(voice) as Promise<Float32Array>
}

const speak = async (id: number, phonemes: string, voice: string, speed: number) => {
  const [{ model, tokenizer }, voicePack] = await Promise.all([loadModel(), loadVoice(voice)])
  const { input_ids } = tokenizer(phonemes, { truncation: true }) as { input_ids: Tensor }
  const tokenCount = input_ids.dims.at(-1) ?? 0

  // Tokens are one per character plus a pad at each end; anything else means a symbol was dropped
  if (tokenCount !== [...phonemes].length + 2) {
    throw new Error('Phoneme string did not map one-to-one to Kokoro tokens')
  }

  const styleIndex = Math.min(Math.max(tokenCount - 2, 0), MAX_STYLE_INDEX) * STYLE_SIZE
  const outputs = await model({
    input_ids,
    style: new Tensor('float32', voicePack.slice(styleIndex, styleIndex + STYLE_SIZE), [1, STYLE_SIZE]),
    speed: new Tensor('float32', [speed], [1]),
  })

  const waveform = new Float32Array(outputs.waveform.data as Float32Array)
  const durations = new Float32Array(outputs.durations.data as Float32Array)
  post({ type: 'audio', id, waveform, durations }, [waveform.buffer, durations.buffer])
}

self.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  try {
    if (data.type === 'load') {
      await Promise.all([loadModel(), loadVoice(data.voice)])
      post({ type: 'ready' })
      return
    }
    await speak(data.id, data.phonemes, data.voice, data.speed)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    post({ type: 'error', id: data.type === 'speak' ? data.id : null, message })
  }
}
