import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

import { resetAudioOutput, unlockAudio } from '@/services/audioOutput'
import { getNeuralStatus, restartNeuralVoice, subscribeNeuralStatus } from '@/services/neuralVoice'

export type RepairState = 'idle' | 'repairing' | 'done' | 'failed'

interface UseVoiceRepairReturn {
  state: RepairState
  /** true when the engine gave up on its own and needs the learner */
  isNeeded: boolean
  repair: () => Promise<void>
}

const RESULT_VISIBLE_MS = 4_000

/** Restarts everything that makes the reference voice: engine, audio output and system voice. */
const useVoiceRepair = (): UseVoiceRepairReturn => {
  const [state, setState] = useState<RepairState>('idle')
  const status = useSyncExternalStore(subscribeNeuralStatus, getNeuralStatus)

  useEffect(() => {
    if (state !== 'done' && state !== 'failed') return
    const timer = setTimeout(() => setState('idle'), RESULT_VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [state])

  const repair = useCallback(async () => {
    setState('repairing')
    window.speechSynthesis?.cancel()
    resetAudioOutput()
    unlockAudio()
    // An idle engine means the learner chose the classic voice
    const isWorking = getNeuralStatus().state === 'idle' || (await restartNeuralVoice())
    setState(isWorking ? 'done' : 'failed')
  }, [])

  return { state, isNeeded: status.state === 'error', repair }
}

export default useVoiceRepair
