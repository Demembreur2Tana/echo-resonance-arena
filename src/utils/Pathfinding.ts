/** Voisins en 4 directions (N/S/E/W) — style Dofus */
const DIRS = [[0,-1],[0,1],[-1,0],[1,0]] as const;

/**
 * BFS : retourne toutes les cases accessibles depuis (sx,sy) en ≤ maxSteps pas.
 * blockedFn(gx,gy) = true si la case est infranchissable.
 */
export function bfsReachable(
  cols: number, rows: number,
  blockedFn: (gx: number, gy: number) => boolean,
  sx: number, sy: number,
  maxSteps: number,
): Set<string> {
  const result  = new Set<string>();
  const visited = new Set<string>([`${sx},${sy}`]);
  const queue: Array<{gx: number; gy: number; steps: number}> = [
    { gx: sx, gy: sy, steps: 0 },
  ];

  while (queue.length) {
    const { gx, gy, steps } = queue.shift()!;
    if (steps > 0) result.add(`${gx},${gy}`);
    if (steps >= maxSteps) continue;

    for (const [dx, dy] of DIRS) {
      const nx = gx + dx, ny = gy + dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      if (visited.has(key) || blockedFn(nx, ny)) continue;
      visited.add(key);
      queue.push({ gx: nx, gy: ny, steps: steps + 1 });
    }
  }
  return result;
}

/**
 * BFS : retourne le cout exact en pas pour chaque case accessible.
 */
export function bfsDistances(
  cols: number, rows: number,
  blockedFn: (gx: number, gy: number) => boolean,
  sx: number, sy: number,
  maxSteps: number,
): Map<string, number> {
  const distances = new Map<string, number>();
  const visited = new Set<string>([`${sx},${sy}`]);
  const queue: Array<{ gx: number; gy: number; steps: number }> = [
    { gx: sx, gy: sy, steps: 0 },
  ];

  while (queue.length) {
    const { gx, gy, steps } = queue.shift()!;
    if (steps > 0) distances.set(`${gx},${gy}`, steps);
    if (steps >= maxSteps) continue;

    for (const [dx, dy] of DIRS) {
      const nx = gx + dx;
      const ny = gy + dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      if (visited.has(key) || blockedFn(nx, ny)) continue;
      visited.add(key);
      queue.push({ gx: nx, gy: ny, steps: steps + 1 });
    }
  }

  return distances;
}

/**
 * BFS : retourne le premier pas du chemin le plus court de (sx,sy) à (tx,ty).
 * Retourne null si aucun chemin n'existe.
 */
export function bfsNextStep(
  cols: number, rows: number,
  blockedFn: (gx: number, gy: number) => boolean,
  sx: number, sy: number,
  tx: number, ty: number,
): { gx: number; gy: number } | null {
  if (sx === tx && sy === ty) return null;

  const visited = new Set<string>([`${sx},${sy}`]);
  const queue: Array<{ gx: number; gy: number; first: {gx:number;gy:number}|null }> = [
    { gx: sx, gy: sy, first: null },
  ];

  while (queue.length) {
    const { gx, gy, first } = queue.shift()!;

    for (const [dx, dy] of DIRS) {
      const nx = gx + dx, ny = gy + dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      if (visited.has(key) || blockedFn(nx, ny)) continue;
      const step = first ?? { gx: nx, gy: ny };
      if (nx === tx && ny === ty) return step;
      visited.add(key);
      queue.push({ gx: nx, gy: ny, first: step });
    }
  }
  return null;
}

/** Distance de Manhattan (portée de sorts/déplacements) */
export function manhattan(ax: number, ay: number, bx: number, by: number): number {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}
