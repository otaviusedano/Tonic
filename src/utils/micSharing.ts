/**
 * Phones usually give the microphone to one consumer at a time, so recording
 * the learner while speech recognition runs can leave the recognizer deaf.
 * The score matters more than the replay, so recording is what gives way.
 */
const isAndroid = () => /Android/i.test(navigator.userAgent)

/** iPadOS identifies itself as a Mac, but Macs have no touch screen. */
const isAppleTouchDevice = () =>
  /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

let failedTogether = false

export const canRecordWhileListening = () => !isAndroid() && !failedTogether

/** After an attempt where nothing was heard, iPhones and iPads stop recording for the rest of the visit. */
export const reportNothingHeard = () => {
  if (isAppleTouchDevice()) failedTogether = true
}
