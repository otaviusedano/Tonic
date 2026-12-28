import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { WorkerRequest, WorkerResponse } from '../neuralVoice.types'

/** Stand-in for the voice worker; each test decides what it answers. */
class FakeWorker {
  static created: FakeWorker[] = []
  onmessage: ((event: { data: WorkerResponse }) => void) | null = null
  onerror: ((event: { message?: string }) => void) | null = null
  sent: WorkerRequest[] = []
  isTerminated = false

  constructor() {
    FakeWorker.created.push(this)
  }

  postMessage = (message: WorkerRequest) => this.sent.push(message)
  terminate = () => {
    this.isTerminated = true
  }
  answer = (data: WorkerResponse) => this.onmessage?.({ data })
  speakAll = () =>
    this.sent.forEach((message) => {
      if (message.type !== 'speak') return
      this.answer({ type: 'audio', id: message.id, waveform: new Float32Array(1), durations: new Float32Array(1) })
    })
}

const lastWorker = () => FakeWorker.created[FakeWorker.created.length - 1]

const loadReadyEngine = async () => {
  const engine = await import('../neuralVoice')
  engine.loadNeuralVoice()
  lastWorker().answer({ type: 'ready' })
  return engine
}

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  FakeWorker.created = []
  vi.stubGlobal('Worker', FakeWorker)
  vi.stubGlobal('navigator', { onLine: true })
  vi.stubGlobal('caches', { open: async () => ({ keys: async () => [], delete: async () => true }) })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('neural voice engine', () => {
  it('restarts and frees the waiting phrase when the worker goes silent', async () => {
    const engine = await loadReadyEngine()
    const speech = expect(engine.synthesizePhonemes('hˈaɪ', 1)).rejects.toThrow()
    vi.advanceTimersByTime(30_000)
    await speech
    expect(FakeWorker.created[0].isTerminated).toBe(true)
    expect(FakeWorker.created).toHaveLength(2)

    lastWorker().answer({ type: 'ready' })
    const retry = engine.synthesizePhonemes('hˈaɪ', 1)
    lastWorker().speakAll()
    await expect(retry).resolves.toBeDefined()
  })

  it('gives up after repeated crashes, and then refuses work instead of hanging', async () => {
    const engine = await loadReadyEngine()
    for (let crash = 0; crash < 3; crash++) lastWorker().onerror?.({})
    expect(engine.getNeuralStatus().state).toBe('error')
    expect(FakeWorker.created).toHaveLength(3)
    await expect(engine.synthesizePhonemes('hˈaɪ', 1)).rejects.toThrow()
  })

  it('does not restart while a slow download still reports progress', async () => {
    const engine = await import('../neuralVoice')
    engine.loadNeuralVoice()
    for (let step = 1; step <= 10; step++) {
      vi.advanceTimersByTime(30_000)
      lastWorker().answer({ type: 'progress', loaded: step, total: 10 })
    }
    expect(FakeWorker.created).toHaveLength(1)
    expect(engine.getNeuralStatus().state).toBe('loading')
  })

  it('comes back from an error when the learner asks for a repair', async () => {
    const engine = await loadReadyEngine()
    for (let crash = 0; crash < 3; crash++) lastWorker().onerror?.({})
    const repair = engine.restartNeuralVoice()
    lastWorker().answer({ type: 'ready' })
    await expect(repair).resolves.toBe(true)
    expect(engine.getNeuralStatus().state).toBe('ready')
  })
})
