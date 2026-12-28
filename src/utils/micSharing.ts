import { isAndroid, isAppleTouchDevice } from './devices'

/**
 * Phones usually give the microphone to one consumer at a time, so recording
 * the learner while speech recognition runs can leave the recognizer deaf.
 * The score matters more than the replay, so recording is what gives way.
 */
let failedTogether = false

export const canRecordWhileListening = () => !isAndroid() && !failedTogether

/** After an attempt where nothing was heard, iPhones and iPads stop recording for the rest of the visit. */
export const reportNothingHeard = () => {
  if (isAppleTouchDevice()) failedTogether = true
}
