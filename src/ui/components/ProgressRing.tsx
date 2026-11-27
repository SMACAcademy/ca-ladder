import type { ReactNode } from 'react';

export interface ProgressRingProps {
  value: number;
  max: number;
  /** Accessible name, e.g. "XP today". */
  label: string;
  /** Spoken value, e.g. "12 of 50 XP". */
  valueText?: string;
  /** Diameter in px. */
  size?: number;
  stroke?: number;
  /** The colour of the filled arc: a token such as 'var(--hue)' (default the accent). */
  color?: string;
  /** Shown in the middle of the ring. */
  children?: ReactNode;
}

/** A circular progress meter. Values above `max` show a full ring. */
export function ProgressRing({ value, max, label, valueText, size = 96, stroke = 10, color = 'var(--accent)', children }: ProgressRingProps) {
  const safeMax = max > 0 ? max : 1;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / safeMax);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clamped}
      aria-valuetext={valueText}
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg aria-hidden="true" width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--ring-track)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      {children ? <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div> : null}
    </div>
  );
}
