/** Layout of the voice channel grid: the largest avatar at which everybody fits into the box. */
export interface VoiceLayout {
  avatar: number;
  /** Tile width (avatar plus room for the name). */
  tile: number;
  cols: number;
  names: boolean;
  /** False when even the smallest avatars need scrolling. */
  fits: boolean;
}

const nameHeight = (avatar: number, fontScale: number) => Math.min(16, Math.max(11, avatar * 0.25)) * fontScale * 1.25;

/**
 * Tries avatars from large to small, first with names under them, then (for very small boxes) without.
 * Gaps and the ring around a speaking avatar are part of the calculation.
 */
export function fitVoiceGrid(width: number, height: number, count: number, fontScale = 1): VoiceLayout {
  const gapX = 6, gapY = 10, pad = 12;
  if (!(width > 0 && height > 0) || count < 1) return { avatar: 56, tile: 86, cols: Math.max(1, count), names: true, fits: true };
  const attempt = (avatar: number, names: boolean): VoiceLayout | null => {
    const tile = names ? Math.max(avatar + 30, 72) : avatar + 12;
    const cols = Math.min(count, Math.max(1, Math.floor((width - pad + gapX) / (tile + gapX))));
    const rows = Math.ceil(count / cols);
    const tileHeight = avatar + (names ? 6 + nameHeight(avatar, fontScale) : 6);
    return rows * tileHeight + (rows - 1) * gapY + pad <= height ? { avatar, tile, cols, names, fits: true } : null;
  };
  for (let avatar = 120; avatar >= 34; avatar -= 2) { const fit = attempt(avatar, true); if (fit) return fit; }
  for (let avatar = 40; avatar >= 24; avatar -= 2) { const fit = attempt(avatar, false); if (fit) return fit; }
  const cols = Math.min(count, Math.max(1, Math.floor((width - pad + gapX) / (36 + gapX))));
  return { avatar: 24, tile: 36, cols, names: false, fits: false };
}
