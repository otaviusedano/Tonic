export type ScoreTone = 'high' | 'mid' | 'low'

/** Color bands for the UI only. */
export const scoreTone = (score: number): ScoreTone => {
  if (score >= 85) return 'high'
  if (score >= 60) return 'mid'
  return 'low'
}
