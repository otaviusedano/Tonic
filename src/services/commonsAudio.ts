/**
 * Human recordings of single words with a US accent from Wikimedia Commons.
 * Commons stores them as `File:En-us-<word>.ogg` (the files Wiktionary uses
 * on its "Audio (US)" lines). Each file keeps its own free license, so the
 * file page is returned for attribution.
 */
export interface HumanRecording {
  audioUrl: string
  filePageUrl: string
  fileName: string
}

interface CommonsDerivative {
  src: string
  type: string
}

interface CommonsPage {
  missing?: string
  title?: string
  videoinfo?: { url: string; descriptionurl: string; derivatives?: CommonsDerivative[] }[]
}

interface CommonsResponse {
  query?: { pages?: Record<string, CommonsPage> }
}

const API_URL = 'https://commons.wikimedia.org/w/api.php'
const cache = new Map<string, Promise<HumanRecording | null>>()

const canPlayOgg = () => document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"') !== ''

const pickAudioUrl = (originalUrl: string, derivatives: CommonsDerivative[] = []) => {
  if (canPlayOgg()) return originalUrl
  const mp3 = derivatives.find(({ type }) => type.startsWith('audio/mpeg'))
  return mp3?.src ?? null
}

const fetchRecording = async (word: string): Promise<HumanRecording | null> => {
  const fileName = `File:En-us-${word}.ogg`
  const params = new URLSearchParams({
    action: 'query',
    titles: fileName,
    prop: 'videoinfo',
    viprop: 'url|derivatives',
    format: 'json',
    origin: '*',
  })

  const response = await fetch(`${API_URL}?${params}`)
  if (!response.ok) return null

  const data = (await response.json()) as CommonsResponse
  const page = Object.values(data.query?.pages ?? {})[0]
  const info = page?.videoinfo?.[0]
  if (!page || page.missing !== undefined || !info) return null

  const audioUrl = pickAudioUrl(info.url, info.derivatives)
  if (!audioUrl) return null

  return { audioUrl, filePageUrl: info.descriptionurl, fileName: page.title ?? fileName }
}

export const findHumanRecording = (word: string) => {
  const key = word.toLowerCase()
  if (!/^[a-z']+$/.test(key)) return Promise.resolve(null)
  if (!cache.has(key)) {
    cache.set(key, fetchRecording(key).catch(() => null))
  }
  return cache.get(key) as Promise<HumanRecording | null>
}
