import type { WorkerRequest, WorkerResponse } from './neuralVoice.types'

export const NEURAL_VOICE = 'af_heart'

export type NeuralStatus =
  | { state: 'idle' }
  | { state: 'loading'; loaded: number; total: number }
  | { state: 'ready' }
  | { state: 'error'; message: string }

export interface NeuralAudio {
  waveform: Float32Array
  durations: Float32Array
}

export interface NeuralSpeechRequest {
  phonemes: string
  speed: number
}

interface SpeechJob extends NeuralSpeechRequest {
  key: string
  isPrefetch: boolean
  resolve: (audio: NeuralAudio) => void
  reject: (error: Error) => void
}

type StatusListener = (status: NeuralStatus) => void

/** About 200 KB per second of audio; 60 phrases stay well under 20 MB. */
const CACHE_LIMIT = 60

let worker: Worker | null = null
let status: NeuralStatus = { state: 'idle' }
let nextId = 1
const listeners = new Set<StatusListener>()

/** The model speaks one request at a time: playing requests jump ahead of prefetches. */
const queue: SpeechJob[] = []
let active: { id: number; job: SpeechJob } | null = null
const cache = new Map<string, Promise<NeuralAudio>>()

const setStatus = (next: NeuralStatus) => {
  status = next
  listeners.forEach((listener) => listener(status))
}

const cacheKey = ({ phonemes, speed }: NeuralSpeechRequest) => `${speed}|${phonemes}`

const remember = (key: string, audio: Promise<NeuralAudio>) => {
  cache.delete(key)
  cache.set(key, audio)
  if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value as string)
}

const finishActive = (id: number, settle: (job: SpeechJob) => void) => {
  if (active?.id !== id) return
  settle(active.job)
  active = null
  runNext()
}

const handleMessage = ({ data }: MessageEvent<WorkerResponse>) => {
  if (data.type === 'progress') return setStatus({ state: 'loading', loaded: data.loaded, total: data.total })
  if (data.type === 'ready') return setStatus({ state: 'ready' })
  if (data.type === 'audio') {
    return finishActive(data.id, (job) => job.resolve({ waveform: data.waveform, durations: data.durations }))
  }
  if (data.id === null) return setStatus({ state: 'error', message: data.message })
  finishActive(data.id, (job) => job.reject(new Error(data.message)))
}

const getWorker = () => {
  if (!worker) {
    worker = new Worker(new URL('./kokoro.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = handleMessage
  }
  return worker
}

const send = (message: WorkerRequest) => getWorker().postMessage(message)

const runNext = () => {
  if (active) return
  const job = queue.shift()
  if (!job) return
  active = { id: nextId++, job }
  send({ type: 'speak', id: active.id, phonemes: job.phonemes, voice: NEURAL_VOICE, speed: job.speed })
}

/** Moves a queued prefetch to the front, now that something is waiting to play it. */
const promote = (key: string) => {
  const index = queue.findIndex((job) => job.key === key)
  if (index < 0) return
  const [job] = queue.splice(index, 1)
  queue.unshift({ ...job, isPrefetch: false })
}

const request = (speech: NeuralSpeechRequest, isPrefetch: boolean) => {
  const key = cacheKey(speech)
  const cached = cache.get(key)
  if (cached) {
    if (!isPrefetch) promote(key)
    remember(key, cached)
    return cached
  }

  const audio = new Promise<NeuralAudio>((resolve, reject) => {
    const job: SpeechJob = { ...speech, key, isPrefetch, resolve, reject }
    if (isPrefetch) queue.push(job)
    else queue.unshift(job)
  })
  audio.catch(() => {
    if (cache.get(key) === audio) cache.delete(key)
  })
  remember(key, audio)
  runNext()
  return audio
}

/** Starts downloading the model (≈93 MB the first time, then served from the browser cache). */
export const loadNeuralVoice = () => {
  if (status.state === 'loading' || status.state === 'ready') return
  setStatus({ state: 'loading', loaded: 0, total: 0 })
  send({ type: 'load', voice: NEURAL_VOICE })
}

export const getNeuralStatus = () => status

export const subscribeNeuralStatus = (listener: StatusListener) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Audio for a phoneme string; repeated requests are served from memory. */
export const synthesizePhonemes = (phonemes: string, speed: number) => request({ phonemes, speed }, false)

/** Drops prefetches that have not started yet. */
export const cancelPrefetch = () => {
  for (let index = queue.length - 1; index >= 0; index--) {
    const job = queue[index]
    if (!job.isPrefetch) continue
    queue.splice(index, 1)
    job.reject(new Error('Prefetch cancelled'))
  }
}

/** Generates audio in the background, in order, so a later play starts at once. Replaces earlier prefetches. */
export const prefetchSpeech = (requests: NeuralSpeechRequest[]) => {
  cancelPrefetch()
  requests.forEach((speech) => request(speech, true))
}
