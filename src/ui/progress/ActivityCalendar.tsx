import { addDays } from '@/learning/streak';
import { Icon } from '@/ui/components/Icon';

/** One day of the activity calendar. */
export interface CalendarDay {
  /** 'YYYY-MM-DD'. */
  day: string;
  xp: number;
  /** A streak freeze covered the day. */
  frozen: boolean;
  /** The day is after today. */
  future: boolean;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const dateOf = (key: string) => {
  const [year = 0, month = 1, day = 1] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

/** "19 Oct". */
const shortDate = (key: string) => {
  const date = dateOf(key);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()] ?? ''}`;
};

/**
 * The last `weeks` weeks to `today` ('YYYY-MM-DD'), oldest first, each Monday to Sunday: the XP of
 * each day, whether a streak freeze covered it and whether it is still to come.
 */
export function calendarWeeks(
  xpByDay: Record<string, number>,
  frozen: readonly string[],
  today: string,
  weeks = 12,
): CalendarDay[][] {
  const frozenDays = new Set(frozen);
  // Monday of today's week, then back to the Monday of the first week shown.
  const monday = addDays(today, -((dateOf(today).getUTCDay() + 6) % 7));
  const start = addDays(monday, -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = addDays(start, w * 7 + d);
      return { day, xp: xpByDay[day] ?? 0, frozen: frozenDays.has(day), future: day > today };
    }),
  );
}

/** What a day's cell says: "Mon 19 Oct: 40 XP", with "Today, " before today and "streak frozen" on a frozen day. */
export function calendarDayLabel(cell: CalendarDay, today: string): string {
  const name = `${cell.day === today ? 'Today, ' : ''}${WEEKDAYS[dateOf(cell.day).getUTCDay()] ?? ''} ${shortDate(cell.day)}`;
  if (cell.future) return `${name}: still to come`;
  return `${name}: ${cell.xp} XP${cell.frozen ? ', streak frozen' : ''}`;
}

/** The accent step for a day's XP: none, under half the daily goal, under the goal, the goal reached. */
export function heatLevel(xp: number, goal: number): 0 | 1 | 2 | 3 {
  if (xp <= 0) return 0;
  if (xp >= goal) return 3;
  return xp * 2 >= goal ? 2 : 1;
}

/** A day's XP as it fits in its cell: "40", or from 1,000 "1.2k" (tenths, rounded down), and from 10,000 "12k". */
export function compactXp(xp: number): string {
  if (xp < 1000) return String(xp);
  if (xp < 10_000) return `${Math.floor(xp / 100) / 10}k`;
  return `${Math.floor(xp / 1000)}k`;
}

const HEAT_CLASS = ['bg-surface-2 text-muted', 'fl-heat-1', 'fl-heat-2', 'fl-heat-3'] as const;

const LEGEND = [
  { level: 1, label: 'Under half the goal' },
  { level: 2, label: 'Half the goal or more' },
  { level: 3, label: 'Goal reached' },
] as const;

/**
 * The XP shown in a cell. Phone cells are about 24 px wide: a figure longer than three characters
 * ("1.2k") shows from `sm` only, and the cell's label and title still give the full value.
 */
function CellXp({ xp }: { xp: number }) {
  const text = compactXp(xp);
  return <span className={text.length > 3 ? 'hidden sm:inline' : undefined}>{text}</span>;
}

/**
 * XP on each day of the last 12 weeks as a table: a row per week, a column per weekday. The shade
 * (three steps of the accent, by the share of the daily goal) is never alone: each cell shows its XP,
 * a frozen day shows a snowflake, and each cell's text names the day and what was earned.
 */
export function ActivityCalendar({
  xpByDay,
  frozen,
  today,
  goal,
}: {
  xpByDay: Record<string, number>;
  frozen: readonly string[];
  today: string;
  goal: number;
}) {
  const weeks = calendarWeeks(xpByDay, frozen, today);
  return (
    <div className="mt-2">
      <table className="w-full table-fixed border-separate border-spacing-1 text-center">
        <caption className="sr-only">XP on each day of the last 12 weeks</caption>
        <thead>
          <tr>
            <th scope="col" className="w-14 text-left text-xs font-medium text-muted">
              Week of
            </th>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
              <th key={day} scope="col" className="text-xs font-medium text-muted">
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]?.day}>
              <th scope="row" className="text-left text-xs font-medium whitespace-nowrap text-muted">
                {shortDate(week[0]?.day ?? today)}
              </th>
              {week.map((cell) => {
                const label = calendarDayLabel(cell, today);
                const heat = cell.future ? 'border border-dashed border-divider' : HEAT_CLASS[heatLevel(cell.xp, goal)];
                return (
                  <td key={cell.day} className="p-0">
                    <span
                      aria-hidden="true"
                      title={label}
                      className={`flex h-7 items-center justify-center overflow-hidden rounded-md text-xs font-semibold tabular-nums ${heat} ${
                        cell.day === today ? 'ring-2 ring-accent' : ''
                      }`}
                    >
                      {cell.frozen ? <Icon name="snowflake" size={14} /> : !cell.future && cell.xp > 0 ? <CellXp xp={cell.xp} /> : null}
                    </span>
                    <span className="sr-only">{label}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted">
        {LEGEND.map(({ level, label }) => (
          <li key={level} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={`inline-block h-4 w-4 rounded ${HEAT_CLASS[level]}`} />
            {label}
          </li>
        ))}
        <li className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-flex h-4 w-4 items-center justify-center rounded bg-surface-2 text-fg">
            <Icon name="snowflake" size={12} />
          </span>
          Streak frozen
        </li>
      </ul>
    </div>
  );
}
