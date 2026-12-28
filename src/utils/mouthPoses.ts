/**
 * Typical mouth position for each of the 39 CMUdict phonemes, drawn from the
 * standard articulatory description of General American English:
 * place and manner for consonants, height / backness / rounding for vowels.
 * Values are for a front-view illustration, not measurements.
 */
export type TonguePlace = 'rest' | 'teeth' | 'ridge' | 'palate' | 'back' | 'low' | 'curled'

export interface MouthPose {
  /** 0 = closed jaw, 1 = wide open */
  jaw: number
  /** 0 = neutral, 1 = fully rounded and pushed forward */
  round: number
  /** 0 = neutral, 1 = spread as in a smile */
  spread: number
  lipsClosed?: boolean
  lowerLipToTeeth?: boolean
  tongue: TonguePlace
  /** Diphthongs move toward the pose of this phoneme */
  glideTo?: string
}

export const REST_POSE: MouthPose = { jaw: 0.08, round: 0, spread: 0.1, tongue: 'rest' }

export const MOUTH_POSES: Record<string, MouthPose> = {
  // Bilabials: both lips close
  P: { jaw: 0.08, round: 0, spread: 0, lipsClosed: true, tongue: 'rest' },
  B: { jaw: 0.08, round: 0, spread: 0, lipsClosed: true, tongue: 'rest' },
  M: { jaw: 0.08, round: 0, spread: 0, lipsClosed: true, tongue: 'rest' },
  // Labiodentals: lower lip against upper teeth
  F: { jaw: 0.15, round: 0, spread: 0.2, lowerLipToTeeth: true, tongue: 'rest' },
  V: { jaw: 0.15, round: 0, spread: 0.2, lowerLipToTeeth: true, tongue: 'rest' },
  // Dentals: tongue tip between the teeth
  TH: { jaw: 0.25, round: 0, spread: 0.2, tongue: 'teeth' },
  DH: { jaw: 0.25, round: 0, spread: 0.2, tongue: 'teeth' },
  // Alveolars: tongue tip on the ridge behind the upper teeth
  T: { jaw: 0.2, round: 0, spread: 0.25, tongue: 'ridge' },
  D: { jaw: 0.2, round: 0, spread: 0.25, tongue: 'ridge' },
  N: { jaw: 0.2, round: 0, spread: 0.2, tongue: 'ridge' },
  L: { jaw: 0.3, round: 0, spread: 0.2, tongue: 'ridge' },
  S: { jaw: 0.1, round: 0, spread: 0.4, tongue: 'ridge' },
  Z: { jaw: 0.1, round: 0, spread: 0.4, tongue: 'ridge' },
  // Postalveolars: lips slightly rounded and pushed forward
  SH: { jaw: 0.15, round: 0.55, spread: 0, tongue: 'palate' },
  ZH: { jaw: 0.15, round: 0.55, spread: 0, tongue: 'palate' },
  CH: { jaw: 0.15, round: 0.5, spread: 0, tongue: 'ridge' },
  JH: { jaw: 0.15, round: 0.5, spread: 0, tongue: 'ridge' },
  // Approximants
  R: { jaw: 0.25, round: 0.45, spread: 0, tongue: 'curled' },
  Y: { jaw: 0.15, round: 0, spread: 0.5, tongue: 'palate' },
  W: { jaw: 0.15, round: 0.9, spread: 0, tongue: 'back' },
  // Velars: back of the tongue against the soft palate
  K: { jaw: 0.3, round: 0, spread: 0.2, tongue: 'back' },
  G: { jaw: 0.3, round: 0, spread: 0.2, tongue: 'back' },
  NG: { jaw: 0.3, round: 0, spread: 0.2, tongue: 'back' },
  // Glottal
  HH: { jaw: 0.45, round: 0, spread: 0.15, tongue: 'rest' },
  // Front vowels, unrounded
  IY: { jaw: 0.15, round: 0, spread: 0.85, tongue: 'palate' },
  IH: { jaw: 0.25, round: 0, spread: 0.55, tongue: 'palate' },
  EH: { jaw: 0.45, round: 0, spread: 0.45, tongue: 'rest' },
  AE: { jaw: 0.7, round: 0, spread: 0.55, tongue: 'low' },
  // Central and back vowels
  AH: { jaw: 0.5, round: 0, spread: 0.15, tongue: 'rest' },
  AA: { jaw: 0.9, round: 0, spread: 0.1, tongue: 'low' },
  AO: { jaw: 0.65, round: 0.5, spread: 0, tongue: 'low' },
  ER: { jaw: 0.3, round: 0.35, spread: 0, tongue: 'curled' },
  UH: { jaw: 0.3, round: 0.55, spread: 0, tongue: 'back' },
  UW: { jaw: 0.15, round: 1, spread: 0, tongue: 'back' },
  // Diphthongs
  EY: { jaw: 0.35, round: 0, spread: 0.5, tongue: 'rest', glideTo: 'IY' },
  AY: { jaw: 0.85, round: 0, spread: 0.15, tongue: 'low', glideTo: 'IY' },
  AW: { jaw: 0.85, round: 0, spread: 0.15, tongue: 'low', glideTo: 'UW' },
  OY: { jaw: 0.6, round: 0.6, spread: 0, tongue: 'low', glideTo: 'IY' },
  OW: { jaw: 0.45, round: 0.75, spread: 0, tongue: 'back', glideTo: 'UW' },
}

const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount

export const blendPoses = (from: MouthPose, to: MouthPose, amount: number): MouthPose => {
  const discrete = amount < 0.5 ? from : to
  return {
    jaw: lerp(from.jaw, to.jaw, amount),
    round: lerp(from.round, to.round, amount),
    spread: lerp(from.spread, to.spread, amount),
    lipsClosed: discrete.lipsClosed,
    lowerLipToTeeth: discrete.lowerLipToTeeth,
    tongue: discrete.tongue,
  }
}

/** Pose for a phoneme at a point (0–1) of its duration; diphthongs glide in their second half. */
export const poseAt = (symbol: string | null, progress: number): MouthPose => {
  const pose = (symbol && MOUTH_POSES[symbol]) || REST_POSE
  if (!pose.glideTo) return pose
  return blendPoses(pose, MOUTH_POSES[pose.glideTo], Math.max(0, (progress - 0.4) / 0.6))
}

const TONGUE_TIPS: Record<TonguePlace, string | null> = {
  rest: null,
  teeth: 'ponta da língua entre os dentes',
  ridge: 'ponta da língua logo atrás dos dentes de cima',
  palate: 'língua alta, perto do céu da boca',
  back: 'parte de trás da língua sobe',
  low: 'língua baixa',
  curled: 'língua recuada, sem encostar no céu da boca',
}

/** Short description, in Portuguese, of the mouth position drawn for a phoneme. */
export const describePose = (symbol: string) => {
  const pose = MOUTH_POSES[symbol]
  if (!pose) return []
  const tips: string[] = []
  if (pose.lipsClosed) tips.push('lábios fechados')
  else if (pose.lowerLipToTeeth) tips.push('lábio de baixo encosta nos dentes de cima')
  else if (pose.round >= 0.7) tips.push('lábios bem arredondados, para a frente')
  else if (pose.round >= 0.35) tips.push('lábios levemente arredondados')
  else if (pose.spread >= 0.5) tips.push('lábios esticados, como num sorriso')
  if (!pose.lipsClosed) {
    if (pose.jaw >= 0.65) tips.push('boca bem aberta')
    else if (pose.jaw <= 0.2) tips.push('boca quase fechada')
    else tips.push('boca entreaberta')
  }
  const tongue = TONGUE_TIPS[pose.tongue]
  if (tongue) tips.push(tongue)
  if (pose.glideTo) tips.push(`desliza para a posição de /${pose.glideTo === 'IY' ? 'i' : 'u'}/`)
  return tips
}
