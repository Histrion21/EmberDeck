// Pure layout helper for tile grids (PC controls, PC actions); no React, so tests can use it.
/** Columns and rows for `count` tiles in a box: the arrangement with the largest square that fits in each tile. */
export function fitTiles(count: number, width: number, height: number): { cols: number; rows: number } {
  let best = { cols: Math.min(count, 2), rows: Math.ceil(count / 2), size: 0 };
  if (!(width > 0 && height > 0) || count < 1) return best;
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const size = Math.min(width / cols, height / rows);
    if (size > best.size + .5) best = { cols, rows, size };
  }
  return best;
}
