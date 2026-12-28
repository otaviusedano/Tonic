export type AlignmentOp =
  | { type: 'match'; target: number; heard: number }
  | { type: 'sub'; target: number; heard: number }
  | { type: 'del'; target: number }
  | { type: 'ins'; heard: number }

export interface Alignment {
  distance: number
  ops: AlignmentOp[]
}

/** Levenshtein alignment (unit costs) with backtrace. */
export const align = (target: string[], heard: string[]): Alignment => {
  const rows = target.length + 1
  const cols = heard.length + 1
  const cost = Array.from({ length: rows }, () => new Array<number>(cols).fill(0))

  for (let i = 0; i < rows; i++) cost[i][0] = i
  for (let j = 0; j < cols; j++) cost[0][j] = j

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const substitution = cost[i - 1][j - 1] + (target[i - 1] === heard[j - 1] ? 0 : 1)
      cost[i][j] = Math.min(substitution, cost[i - 1][j] + 1, cost[i][j - 1] + 1)
    }
  }

  const ops: AlignmentOp[] = []
  let i = target.length
  let j = heard.length
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0) {
      const same = target[i - 1] === heard[j - 1]
      if (cost[i][j] === cost[i - 1][j - 1] + (same ? 0 : 1)) {
        ops.push({ type: same ? 'match' : 'sub', target: i - 1, heard: j - 1 })
        i--
        j--
        continue
      }
    }
    if (i > 0 && cost[i][j] === cost[i - 1][j] + 1) {
      ops.push({ type: 'del', target: i - 1 })
      i--
      continue
    }
    ops.push({ type: 'ins', heard: j - 1 })
    j--
  }

  return { distance: cost[target.length][heard.length], ops: ops.reverse() }
}

export const editDistance = (target: string[], heard: string[]) => {
  let previous = Array.from({ length: heard.length + 1 }, (_, j) => j)
  for (let i = 1; i <= target.length; i++) {
    const current = [i]
    for (let j = 1; j <= heard.length; j++) {
      const substitution = previous[j - 1] + (target[i - 1] === heard[j - 1] ? 0 : 1)
      current.push(Math.min(substitution, previous[j] + 1, current[j - 1] + 1))
    }
    previous = current
  }
  return previous[heard.length]
}
