import { useEffect, useRef, useState } from 'react'

import type { Playback } from '@/hooks/UsePronouncer'
import { phoneToIpa } from '@/utils/arpabet'
import { blendPoses, poseAt, REST_POSE, type MouthPose } from '@/utils/mouthPoses'
import { phoneAt } from '@/utils/timeline'
import styles from './MouthDiagram.module.css'

interface MouthDiagramProps {
  playback: Playback | null
  words: string[]
  /** Pose shown when idle, e.g. the first phone of a word */
  idleSymbol?: string | null
  size?: 'regular' | 'large'
}

interface Frame {
  pose: MouthPose
  symbol: string | null
  wordIndex: number | null
}

const SMOOTHING = 0.35
const WIDTH = 220
const HEIGHT = 150
const CENTER_X = WIDTH / 2
const CENTER_Y = HEIGHT / 2

const TONGUE_LIFT: Record<MouthPose['tongue'], number> = {
  rest: 0.25,
  low: 0.1,
  back: 0.35,
  palate: 0.6,
  ridge: 0.75,
  curled: 0.5,
  teeth: 0.55,
}

/** Front view of the mouth drawn from pose parameters. */
const MouthShape = ({ pose }: { pose: MouthPose }) => {
  const width = 132 * (1 + 0.28 * pose.spread - 0.42 * pose.round)
  const opening = pose.lipsClosed ? 0 : 6 + pose.jaw * 58
  const lipThickness = 13 + pose.round * 7
  const halfWidth = width / 2
  const top = CENTER_Y - opening * 0.42
  const bottom = CENTER_Y + opening * 0.58
  const left = CENTER_X - halfWidth
  const right = CENTER_X + halfWidth
  const cornerPull = pose.round * 10

  const outer = `M ${left} ${CENTER_Y}
    C ${left + 18 + cornerPull} ${top - lipThickness - 8}, ${CENTER_X - 22} ${top - lipThickness - 4}, ${CENTER_X} ${top - lipThickness + 4}
    C ${CENTER_X + 22} ${top - lipThickness - 4}, ${right - 18 - cornerPull} ${top - lipThickness - 8}, ${right} ${CENTER_Y}
    C ${right - 14 - cornerPull} ${bottom + lipThickness + 6}, ${left + 14 + cornerPull} ${bottom + lipThickness + 6}, ${left} ${CENTER_Y} Z`

  const innerHalf = halfWidth - 12 - pose.round * 6
  const inner = `M ${CENTER_X - innerHalf} ${CENTER_Y}
    Q ${CENTER_X} ${top - 4}, ${CENTER_X + innerHalf} ${CENTER_Y}
    Q ${CENTER_X} ${bottom + 4}, ${CENTER_X - innerHalf} ${CENTER_Y} Z`

  const teethWidth = Math.max(innerHalf * 1.5, 10)
  const tongueTop = bottom - (bottom - top) * TONGUE_LIFT[pose.tongue]
  const tongueTipX = pose.tongue === 'teeth' ? CENTER_X : CENTER_X
  const tongueTipY = pose.tongue === 'teeth' ? CENTER_Y + 2 : tongueTop

  return (
    <svg className={styles.svg} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
      <defs>
        <clipPath id="mouth-inner">
          <path d={inner} />
        </clipPath>
      </defs>
      <path d={outer} className={styles.lips} />
      {opening > 0 && (
        <g clipPath="url(#mouth-inner)">
          <rect x={0} y={0} width={WIDTH} height={HEIGHT} className={styles.cavity} />
          <path
            className={styles.tongue}
            d={`M ${CENTER_X - innerHalf} ${bottom + 6}
              Q ${CENTER_X - innerHalf * 0.6} ${tongueTop + 6}, ${tongueTipX} ${tongueTipY}
              Q ${CENTER_X + innerHalf * 0.6} ${tongueTop + 6}, ${CENTER_X + innerHalf} ${bottom + 6} Z`}
          />
          <rect x={CENTER_X - teethWidth / 2} y={top - 6} width={teethWidth} height={11} rx={3} className={styles.teeth} />
          {!pose.lowerLipToTeeth && (
            <rect x={CENTER_X - teethWidth / 2.4} y={bottom - 6} width={teethWidth / 1.2} height={9} rx={3} className={styles.teeth} />
          )}
        </g>
      )}
      {pose.lowerLipToTeeth && (
        <rect x={CENTER_X - 26} y={CENTER_Y - 4} width={52} height={7} rx={3} className={styles.teeth} />
      )}
      {pose.lipsClosed && <path d={`M ${left + 6} ${CENTER_Y} Q ${CENTER_X} ${CENTER_Y + 3}, ${right - 6} ${CENTER_Y}`} className={styles.seam} />}
    </svg>
  )
}

const MouthDiagram = ({ playback, words, idleSymbol = null, size = 'regular' }: MouthDiagramProps) => {
  const idlePose = idleSymbol ? poseAt(idleSymbol, 0) : REST_POSE
  const [frame, setFrame] = useState<Frame>({ pose: idlePose, symbol: idleSymbol, wordIndex: null })
  const poseRef = useRef<MouthPose>(idlePose)

  useEffect(() => {
    let handle = 0
    const tick = () => {
      const elapsed = playback ? performance.now() - playback.startedAt : 0
      const current = playback ? phoneAt(playback.timeline, elapsed) : null
      const progress = current ? (elapsed - current.startMs) / Math.max(current.endMs - current.startMs, 1) : 0
      const target = playback ? poseAt(current?.symbol ?? null, progress) : idlePose
      const previous = poseRef.current
      poseRef.current = blendPoses(previous, target, SMOOTHING)
      setFrame({
        pose: poseRef.current,
        symbol: playback ? (current?.symbol ?? null) : idleSymbol,
        wordIndex: current?.wordIndex ?? null,
      })
      // While idle, stop animating once the mouth has settled
      const settled =
        Math.abs(previous.jaw - target.jaw) + Math.abs(previous.round - target.round) + Math.abs(previous.spread - target.spread) < 0.005
      if (playback || !settled) handle = requestAnimationFrame(tick)
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
    // idlePose is derived from idleSymbol
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playback, idleSymbol])

  const label = frame.symbol ? `/${phoneToIpa({ symbol: frame.symbol, stress: null })}/` : '—'

  return (
    <figure className={`${styles.mouth} ${styles[size]}`}>
      <MouthShape pose={frame.pose} />
      <figcaption className={styles.caption}>
        <span className={styles.phone}>{label}</span>
        {playback && frame.wordIndex !== null && <span className={styles.word}>{words[frame.wordIndex]}</span>}
        <span className={styles.timing}>
          {playback ? (playback.isEstimated ? 'tempo estimado' : 'tempo real da voz neural') : 'posição da boca'}
        </span>
      </figcaption>
    </figure>
  )
}

export default MouthDiagram
