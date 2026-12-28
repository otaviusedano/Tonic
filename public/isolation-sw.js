// GitHub Pages cannot send custom headers. This worker adds the ones that let
// the neural voice use several CPU threads (see src/services/crossOriginIsolation.ts).
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

const withIsolationHeaders = async (request) => {
  const response = await fetch(request)
  if (response.status === 0 || response.redirected) return response
  const headers = new Headers(response.headers)
  headers.set('Cross-Origin-Opener-Policy', 'same-origin')
  headers.set('Cross-Origin-Embedder-Policy', 'credentialless')
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  event.respondWith(withIsolationHeaders(request))
})
