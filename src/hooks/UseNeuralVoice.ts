import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

import { getNeuralStatus, loadNeuralVoice, subscribeNeuralStatus } from '@/services/neuralVoice'
import { readJson, writeJson } from '@/services/storage'

export type VoiceMode = 'neural' | 'classic'

const VOICE_MODE_KEY = 'tonic.voice-mode'

/** Chosen voice (saved) and the neural model's download state. */
const useNeuralVoice = () => {
  const [mode, setModeState] = useState<VoiceMode>(() => readJson<VoiceMode>(VOICE_MODE_KEY, 'neural'))
  const status = useSyncExternalStore(subscribeNeuralStatus, getNeuralStatus)

  useEffect(() => {
    if (mode === 'neural') loadNeuralVoice()
  }, [mode])

  const setMode = useCallback((next: VoiceMode) => {
    writeJson(VOICE_MODE_KEY, next)
    setModeState(next)
  }, [])

  return { mode, setMode, status, isNeuralActive: mode === 'neural' && status.state === 'ready' }
}

export default useNeuralVoice
