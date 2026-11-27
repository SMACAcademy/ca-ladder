'use client';

import { Sheet } from '@/ui/components/Sheet';
import { useModKeyLabel } from './useShortcuts';

/** The keyboard shortcuts, opened with "?". */
export function ShortcutsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const mod = useModKeyLabel();
  const rows: readonly [string, string][] = [
    [`${mod} K`, 'Go to a page, paper or topic'],
    ['/', 'Search topics in a paper'],
    ['?', 'Show these shortcuts'],
  ];
  return (
    <Sheet open={open} onClose={onClose} title="Keyboard shortcuts">
      <table className="w-full text-left">
        <thead className="sr-only">
          <tr>
            <th scope="col">Keys</th>
            <th scope="col">What they do</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([keys, does]) => (
            <tr key={does} className="border-t border-divider first:border-t-0">
              <td className="py-3 pr-4 align-top whitespace-nowrap">
                <kbd className="rounded-control border border-divider bg-surface-2 px-2 py-0.5 font-sans text-sm font-semibold">{keys}</kbd>
              </td>
              <td className="py-3">{does}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Sheet>
  );
}
