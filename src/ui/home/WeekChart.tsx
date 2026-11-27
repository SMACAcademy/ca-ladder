const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function weekdayOf(key: string): string {
  const [year = 0, month = 1, day = 1] = key.split('-').map(Number);
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] ?? '';
}

/** XP on each of the last seven days as bars drawn with CSS, with the same figures in a table for screen readers. */
export function WeekChart({ xpByDay }: { xpByDay: Record<string, number> }) {
  const days = Object.entries(xpByDay);
  const most = Math.max(1, ...days.map(([, xp]) => xp));
  const total = days.reduce((sum, [, xp]) => sum + xp, 0);
  return (
    <div>
      <p className="text-sm font-medium text-muted">This week: {total} XP</p>
      <div aria-hidden="true" className="mt-2 flex h-24 items-end gap-1.5">
        {days.map(([day, xp], index) => (
          <div key={day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <div
              className={`w-full rounded-t-md ${xp > 0 ? 'fl-bar' : 'bg-surface-2'} ${index === days.length - 1 ? 'fl-bar-today' : ''}`}
              style={{ height: `${xp > 0 ? Math.max(8, Math.round((xp / most) * 100)) : 4}%` }}
            />
            <span className="text-xs text-muted">{weekdayOf(day)}</span>
          </div>
        ))}
      </div>
      <table className="sr-only">
        <caption>XP in the last 7 days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">XP</th>
          </tr>
        </thead>
        <tbody>
          {days.map(([day, xp], index) => (
            <tr key={day}>
              <th scope="row">{`${index === days.length - 1 ? 'Today, ' : ''}${weekdayOf(day)} ${day}`}</th>
              <td>{xp}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
