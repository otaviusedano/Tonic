/** The page's single audio output for generated speech. */
let context: AudioContext | null = null
let endCurrent: (() => void) | undefined

const RESUME_TIMEOUT_MS = 1_000
/** A running output moves its clock almost at once; Bluetooth headphones may need a moment to wake up. */
const CLOCK_CHECK_MS = 1_500
/** Extra time for Bluetooth and slow outputs before giving up on the end event */
const END_MARGIN_MS = 2_000

export interface Sound {
  /** Resolves when the sound ends or is stopped; rejects when the output is stuck */
  finished: Promise<void>
  stop: () => void
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const getContext = () => {
  if (!context || context.state === 'closed') context = new AudioContext()
  return context
}

/** Safari only lets audio start if the context is resumed during the tap, before any await. */
export const unlockAudio = () => {
  getContext()
    .resume()
    .catch(() => undefined)
}

/** Throws the current output away; the next sound opens a new one on the system's current device. */
export const resetAudioOutput = () => {
  context?.close().catch(() => undefined)
  context = null
  endCurrent?.()
}

/** Plays samples and notices when the output accepts them but never plays them. */
export const playSamples = async (samples: Float32Array, sampleRate: number): Promise<Sound> => {
  const output = getContext()
  // resume() can stay pending forever when the system interrupted the audio
  await Promise.race([output.resume(), wait(RESUME_TIMEOUT_MS)])

  const buffer = output.createBuffer(1, samples.length, sampleRate)
  buffer.copyToChannel(new Float32Array(samples), 0)
  const source = output.createBufferSource()
  source.buffer = buffer
  source.connect(output.destination)

  const startedAt = output.currentTime
  const finished = new Promise<void>((resolve, reject) => {
    const clockCheck = setTimeout(() => {
      if (output.currentTime > startedAt) return
      reject(new Error('Audio output is stuck'))
      if (context === output) resetAudioOutput()
    }, CLOCK_CHECK_MS)
    const settle = () => {
      clearTimeout(clockCheck)
      clearTimeout(endCheck)
      resolve()
    }
    const endCheck = setTimeout(settle, (samples.length / sampleRate) * 1000 + END_MARGIN_MS)
    source.onended = settle
    endCurrent = settle
  })
  source.start()

  return {
    finished,
    stop: () => {
      try {
        source.stop()
      } catch {
        // already stopped
      }
    },
  }
}
