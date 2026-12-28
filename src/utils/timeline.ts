import type { Phone } from '@/types/pronunciation'
import type { TimedPhone } from './kokoroPhonemes'

/**
 * Estimated timeline for voices that report no phoneme timing (system
 * voices and recordings): the known total length, or an assumed average
 * phone length, is split evenly across the phones.
 */
export const ASSUMED_PHONE_MS = 80
/** Slow, silent walk through a syllable's mouth positions when no voice can say it */
export const SILENT_DEMO_PHONE_MS = 450

export const estimateTimeline = (words: Phone[][], totalMs?: number, rate = 1): TimedPhone[] => {
  const phoneCount = words.reduce((sum, phones) => sum + phones.length, 0)
  if (phoneCount === 0) return []
  const phoneMs = totalMs ? totalMs / phoneCount : ASSUMED_PHONE_MS / rate
  const timeline: TimedPhone[] = []
  let cursor = 0
  words.forEach((phones, wordIndex) => {
    phones.forEach(({ symbol }) => {
      timeline.push({ symbol, wordIndex, startMs: cursor, endMs: cursor + phoneMs })
      cursor += phoneMs
    })
  })
  return timeline
}

/** Shifts a timeline so that `wordIndex` starts at `atMs` (used with speech boundary events). */
export const alignWordStart = (timeline: TimedPhone[], wordIndex: number, atMs: number) => {
  const first = timeline.find((phone) => phone.wordIndex === wordIndex)
  if (!first) return timeline
  const shift = atMs - first.startMs
  return timeline.map((phone) =>
    phone.wordIndex !== null && phone.wordIndex >= wordIndex
      ? { ...phone, startMs: phone.startMs + shift, endMs: phone.endMs + shift }
      : phone,
  )
}

export const phoneAt = (timeline: TimedPhone[], elapsedMs: number) =>
  timeline.find(({ startMs, endMs }) => elapsedMs >= startMs && elapsedMs < endMs) ?? null
