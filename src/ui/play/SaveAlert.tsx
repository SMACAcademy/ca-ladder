import { Button } from '@/ui/components/Button';
import type { SaveStatus } from './useSessionSaver';

/** Shown while something the learner did could not be saved; it stays in memory until Retry works. */
export function SaveAlert({ status, onRetry, message }: { status: SaveStatus; onRetry: () => void; message: string }) {
  if (status !== 'error') return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-danger px-3 py-2 text-sm">
      <p className="min-w-0 flex-1">{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}
