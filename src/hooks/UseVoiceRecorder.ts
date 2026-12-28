import { useCallback, useMemo, useRef } from 'react'

/**
 * Records the learner's own voice with MediaRecorder while speech
 * recognition runs. The audio only lives in memory as a blob URL.
 */
const useVoiceRecorder = () => {
  const recorderRef = useRef<MediaRecorder | null>(null)

  const start = useCallback(async () => {
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) return false
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      recorderRef.current = recorder
      recorder.start()
      return true
    } catch {
      return false
    }
  }, [])

  const stop = useCallback(
    () =>
      new Promise<string | null>((resolve) => {
        const recorder = recorderRef.current
        recorderRef.current = null
        if (!recorder || recorder.state === 'inactive') return resolve(null)
        const chunks: Blob[] = []
        recorder.ondataavailable = (event) => event.data.size > 0 && chunks.push(event.data)
        recorder.onstop = () => {
          recorder.stream.getTracks().forEach((track) => track.stop())
          resolve(chunks.length ? URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType })) : null)
        }
        recorder.stop()
      }),
    [],
  )

  return useMemo(() => ({ start, stop }), [start, stop])
}

export default useVoiceRecorder
