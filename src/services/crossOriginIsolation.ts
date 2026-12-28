import { isAppleTouchDevice } from '@/utils/devices'

const RELOADED_KEY = 'tonic.isolation-reload'

/**
 * On hosts without custom headers, a service worker adds COOP/COEP so the
 * neural voice can use several threads (about twice as fast). The headers
 * only apply to a page loaded through the worker, hence one reload on the
 * first visit. iPhones and iPads are left alone: threads need a large block of
 * shared memory that they may refuse, and there the voice would not load.
 */
export const enableCrossOriginIsolation = async () => {
  if (!import.meta.env.PROD || window.crossOriginIsolated) return
  if (isAppleTouchDevice() || !('serviceWorker' in navigator)) return
  try {
    await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}isolation-sw.js`)
    await navigator.serviceWorker.ready
    if (sessionStorage.getItem(RELOADED_KEY)) return
    sessionStorage.setItem(RELOADED_KEY, 'true')
    window.location.reload()
  } catch {
    // Without the worker everything still works, only slower
  }
}
