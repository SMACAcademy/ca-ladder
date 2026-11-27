import type { TopicCheatSheets } from '@/content/cheatSheets';
import { withBase } from '@/ui/basePath';
import { Card } from '@/ui/components/Card';

const LINK = 'inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4';

/**
 * Links to the sheets of the paper's revision cheat sheet that cover the topic, and to the whole cheat sheet.
 * The PDFs are static files outside the Next router (plain <a>, base path added) and are not kept offline.
 */
export function CheatSheetCard({ cheatSheets }: { cheatSheets: TopicCheatSheets }) {
  const { paper, whole, total, sheets } = cheatSheets;
  return (
    <Card title="Cheat sheet">
      <p className="mt-1 text-sm text-muted">
        The {paper} revision cheat sheet: {sheets.length === 1 ? 'the A4 sheet' : 'the A4 sheets'} that cover this topic. Each
        is a PDF that opens in a new tab and needs a connection.
      </p>
      <ul className="mt-2 flex flex-col gap-1">
        {sheets.map((s) => (
          <li key={s.sheet}>
            <a href={withBase(s.href)} target="_blank" rel="noopener" className={`${LINK} break-words`}>
              <span>
                Sheet {s.sheet} of {total}: {s.title} <span className="whitespace-nowrap">(PDF)</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm">
        <a href={withBase(whole)} target="_blank" rel="noopener" className={LINK}>
          The whole {paper} cheat sheet, {total} sheets (PDF)
        </a>
      </p>
    </Card>
  );
}
