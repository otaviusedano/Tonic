export const isAndroid = () => /Android/i.test(navigator.userAgent)

/** iPadOS identifies itself as a Mac, but Macs have no touch screen. */
export const isAppleTouchDevice = () =>
  /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
