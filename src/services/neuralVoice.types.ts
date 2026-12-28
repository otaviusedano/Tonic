export type WorkerRequest =
  | { type: 'load'; voice: string }
  | { type: 'speak'; id: number; phonemes: string; voice: string; speed: number }

export type WorkerResponse =
  | { type: 'progress'; loaded: number; total: number }
  | { type: 'ready' }
  | { type: 'audio'; id: number; waveform: Float32Array; durations: Float32Array }
  | { type: 'error'; id: number | null; message: string }
