export type TranslatorWorkerRequest = { type: 'load' } | { type: 'translate'; id: number; text: string }

export type TranslatorWorkerResponse =
  | { type: 'progress'; loaded: number; total: number }
  | { type: 'ready' }
  | { type: 'translation'; id: number; text: string }
  | { type: 'error'; id: number | null; message: string }
