/** One figure of the learner's: its name and its value. */
export interface StatTile {
  label: string;
  value: string;
}

/**
 * The learner's figures as a row of tiles (from 1024 px; phones have the Today card's pills): each a
 * term and its value, the value shown large above its name. `className` sets the display and columns (a grid).
 */
export function StatTiles({ tiles, className = '' }: { tiles: readonly StatTile[]; className?: string }) {
  return (
    <dl className={`gap-2 ${className}`}>
      {tiles.map((tile) => (
        <div key={tile.label} className="fl-card flex min-w-0 flex-col-reverse justify-end gap-0.5 px-3 py-2.5">
          <dt className="truncate text-xs font-medium text-muted">{tile.label}</dt>
          <dd className="text-xl font-bold leading-tight tabular-nums">{tile.value}</dd>
        </div>
      ))}
    </dl>
  );
}
