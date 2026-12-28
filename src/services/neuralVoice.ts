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

/** Longest silence from the engine while loading; downloads report progress all the time. */
const LOAD_SILENCE_MS = 45_000
/** Longest wait for one phrase, plus a share per sound for slow phones. */
const SPEAK_SILENCE_MS = 10_000
const SPEAK_SILENCE_PER_PHONEME_MS = 400
/** Automatic restarts in a short time before leaving the classic voice in charge. */
const MAX_RESTARTS = 2
const RESTART_WINDOW_MS = 5 * 60_000
const VOICE_CACHES = ['transformers-cache', 'tonic-kokoro-voices']

let worker: Worker | null = null
let status: NeuralStatus = { state: 'idle' }
let nextId = 1
const listeners = new Set<StatusListener>()

/** The model speaks one request at a time: playing requests jump ahead of prefetches. */
const queue: SpeechJob[] = []
let active: { id: number; job: SpeechJob } | null = null
const cache = new Map<string, Promise<NeuralAudio>>()
let watchdog: ReturnType<typeof setTimeout> | undefined
let restarts: number[] = []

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

/** Expects a sign of life from the engine; a worker killed for lack of memory says nothing. */
const watch = (silenceMs: number) => {
  clearTimeout(watchdog)
  watchdog = setTimeout(() => recover('sem resposta'), silenceMs)
}

const watchActive = () => {
  clearTimeout(watchdog)
  if (active) watch(SPEAK_SILENCE_MS + active.job.phonemes.length * SPEAK_SILENCE_PER_PHONEME_MS)
}

const finishActive = (id: number, settle: (job: SpeechJob) => void) => {
  if (active?.id !== id) return
  settle(active.job)
  active = null
  watchActive()
  runNext()
}

const handleMessage = ({ data }: MessageEvent<WorkerResponse>) => {
  if (data.type === 'progress') {
    if (status.state !== 'loading') return
    watch(LOAD_SILENCE_MS)
    return setStatus({ state: 'loading', loaded: data.loaded, total: data.total })
  }
  if (data.type === 'ready') {
    setStatus({ state: 'ready' })
    watchActive()
    return runNext()
  }
  if (data.type === 'audio') {
    return finishActive(data.id, (job) => job.resolve({ waveform: data.waveform, durations: data.durations }))
  }
  if (data.id === null) return recover(data.message)
  finishActive(data.id, (job) => job.reject(new Error(data.message)))
}

const getWorker = () => {
  if (!worker) {
    worker = new Worker(new URL('./kokoro.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = handleMessage
    worker.onerror = ({ message }) => recover(message || 'motor encerrado')
  }
  return worker
}

const send = (message: WorkerRequest) => getWorker().postMessage(message)

const runNext = () => {
  // While loading, a phrase would only make the engine look stuck
  if (active || status.state !== 'ready') return
  const job = queue.shift()
  if (!job) return
  active = { id: nextId++, job }
  send({ type: 'speak', id: active.id, phonemes: job.phonemes, voice: NEURAL_VOICE, speed: job.speed })
  watchActive()
}

/** Ends the worker, which holds over 600 MB, and lets whoever is waiting use the classic voice. */
const stopEngine = (reason: string) => {
  clearTimeout(watchdog)
  worker?.terminate()
  worker = null
  const waiting = [...(active ? [active.job] : []), ...queue.splice(0)]
  active = null
  waiting.forEach((job) => job.reject(new Error(reason)))
}

const startEngine = () => {
  setStatus({ state: 'loading', loaded: 0, total: 0 })
  send({ type: 'load', voice: NEURAL_VOICE })
  watch(LOAD_SILENCE_MS)
}

/** The engine crashed or went silent: start it again, or give up after a few tries. */
const recover = (reason: string) => {
  stopEngine(reason)
  const now = Date.now()
  restarts = restarts.filter((time) => now - time < RESTART_WINDOW_MS)
  if (restarts.length >= MAX_RESTARTS) return setStatus({ state: 'error', message: reason })
  restarts.push(now)
  startEngine()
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

  // Without an engine the job would wait forever
  if (status.state === 'idle' || status.state === 'error') return Promise.reject(new Error('Neural voice unavailable'))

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
  startEngine()
}

const deleteDownloads = async () => {
  for (const name of VOICE_CACHES) {
    const downloads = await caches.open(name)
    const requests = await downloads.keys()
    await Promise.all(requests.filter(({ url }) => /kokoro/i.test(url)).map((request) => downloads.delete(request)))
  }
}

const whenSettled = () =>
  new Promise<boolean>((resolve) => {
    const unsubscribe = subscribeNeuralStatus(({ state }) => {
      if (state === 'loading') return
      unsubscribe()
      resolve(state === 'ready')
    })
  })

const restartOnce = () => {
  stopEngine('Engine restarted')
  cache.clear()
  restarts = []
  startEngine()
  return whenSettled()
}

/** Restarts the engine at the learner's request. If the saved files do not load, downloads them again. */
export const restartNeuralVoice = async () => {
  if (await restartOnce()) return true
  if (!navigator.onLine) return false
  await deleteDownloads().catch(() => undefined)
  return restartOnce()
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
  requests.forEach((speech) => request(speech, true).catch(() => undefined))
}
