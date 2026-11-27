'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { dayKey } from '@/learning/progress';
import { exportBackup, importBackup, validateBackup, type BackupFile, type BackupValidation } from '@/storage/backup';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { Sheet } from '@/ui/components/Sheet';
import { useToast } from '@/ui/components/Toast';
import { courseTitle } from '@/ui/outline';
import { activateFirstLearnerIfNone } from '@/ui/store/actions';
import { useRefresh, useStore } from '@/ui/store/StoreProvider';

type Preview = Extract<BackupValidation, { ok: true }>['preview'];
type Mode = 'merge' | 'replace';

/**
 * Largest restore file read. A pretty-printed attempt record is under 1 KB, so this leaves
 * room for tens of thousands of answers while refusing files that are clearly not backups.
 */
const MAX_BACKUP_MB = 50;
const MAX_BACKUP_BYTES = MAX_BACKUP_MB * 1024 * 1024;

export function backupFileName(now: number): string {
  return `foundation-ladder-backup-${dayKey(now)}.json`;
}

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

/** Hands the browser a file to save, through a temporary Blob URL. */
function download(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function BackupSection() {
  const store = useStore();
  const refresh = useRefresh();
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<{ file: BackupFile; preview: Preview } | null>(null);

  async function exportNow() {
    try {
      const backup = await exportBackup(store);
      download(backupFileName(Date.now()), `${JSON.stringify(backup, null, 2)}\n`);
      toast.show('Backup file ready. Keep it somewhere safe.');
    } catch (err) {
      console.error(err);
      toast.show('The backup could not be made. Try again.', 'error');
    }
  }

  async function chooseFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // the same file can be chosen again
    if (!file) return;
    setError(null);
    if (file.size > MAX_BACKUP_BYTES) {
      setError(`This file is too large to be a backup from this app (over ${MAX_BACKUP_MB} MB). Nothing was changed.`);
      return;
    }
    let json: unknown;
    try {
      json = JSON.parse(await file.text());
    } catch {
      setError('This file is not a backup from this app: it could not be read as JSON. Nothing was changed.');
      return;
    }
    const result = validateBackup(json);
    if (!result.ok) {
      setError(`This backup cannot be restored. ${result.reason.replace(/\.$/, '')}. Nothing was changed.`);
      return;
    }
    setPending({ file: result.file, preview: result.preview });
  }

  async function restore(file: BackupFile, mode: Mode) {
    let added: { learnersAdded: number; eventsAdded: number };
    try {
      added = await importBackup(store, file, mode);
    } catch (err) {
      // importBackup writes in one transaction, so a failure leaves the device as it was.
      console.error(err);
      setPending(null);
      toast.show('The backup could not be restored. Nothing was changed.', 'error');
      return;
    }
    setPending(null);
    const { learnersAdded, eventsAdded } = added;
    toast.show(
      mode === 'replace'
        ? 'Backup restored. This device now holds the backup.'
        : `Backup merged: ${learnersAdded} ${learnersAdded === 1 ? 'learner' : 'learners'} and ${eventsAdded} ${eventsAdded === 1 ? 'record' : 'records'} added.`,
    );
    try {
      await activateFirstLearnerIfNone(store);
    } catch (err) {
      // The backup is in; only choosing who is learning failed.
      console.error(err);
      toast.show('The backup was restored, but no learner could be chosen. Choose one on the Learners page.', 'error');
    }
    await refresh();
  }

  return (
    <Card title="Backup">
      <p className="mt-1 text-muted">
        Progress lives only on this device. Clearing site data or removing the app can lose it, so export a backup now
        and then and keep the file somewhere safe.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button onClick={() => void exportNow()}>Export backup</Button>
        <Button variant="secondary" onClick={() => fileInput.current?.click()}>
          Restore from backup
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          onChange={(e) => void chooseFile(e)}
          className="sr-only"
          tabIndex={-1}
          aria-label="Backup file"
        />
      </div>
      {error ? (
        <p role="alert" className="mt-3 rounded-xl border border-danger p-3 text-sm">
          {error}
        </p>
      ) : null}
      <RestoreSheet pending={pending} onClose={() => setPending(null)} onRestore={restore} />
    </Card>
  );
}

function RestoreSheet({
  pending,
  onClose,
  onRestore,
}: {
  pending: { file: BackupFile; preview: Preview } | null;
  onClose: () => void;
  onRestore: (file: BackupFile, mode: Mode) => Promise<void>;
}) {
  return (
    <Sheet
      open={pending !== null}
      onClose={onClose}
      title="Restore this backup?"
      description={pending ? `Made ${formatWhen(pending.preview.exportedAt)}.` : undefined}
    >
      {pending ? <RestoreSteps pending={pending} onClose={onClose} onRestore={onRestore} /> : null}
    </Sheet>
  );
}

function RestoreSteps({
  pending,
  onClose,
  onRestore,
}: {
  pending: { file: BackupFile; preview: Preview };
  onClose: () => void;
  onRestore: (file: BackupFile, mode: Mode) => Promise<void>;
}) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [busy, setBusy] = useState(false);
  const { learners } = pending.preview;

  async function confirm(chosen: Mode) {
    setBusy(true);
    await onRestore(pending.file, chosen);
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="font-semibold">
          {learners.length === 1 ? '1 learner in this backup' : `${learners.length} learners in this backup`}
        </h3>
        <ul className="mt-2 flex flex-col gap-2">
          {learners.map((l, i) => (
            <li key={i} className="rounded-xl border border-divider p-3">
              <p className="font-medium">{l.nickname}</p>
              <p className="text-sm text-muted">
                {courseTitle(l.courseId)} · {l.events} {l.events === 1 ? 'record' : 'records'} · {l.xp} XP
              </p>
            </li>
          ))}
        </ul>
      </div>

      {mode === null ? (
        <div className="flex flex-col gap-2">
          <Button onClick={() => setMode('merge')}>Merge with this device</Button>
          <p className="text-sm text-muted">Adds learners and progress this device does not have. Nothing here is removed.</p>
          <Button variant="secondary" onClick={() => setMode('replace')}>
            Replace this device
          </Button>
          <p className="text-sm text-muted">Removes every learner and all progress on this device, then loads the backup.</p>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-xl border border-control p-3">
          <p className="font-medium">
            {mode === 'merge'
              ? 'Merge this backup into this device?'
              : 'Replace everything on this device with this backup? Current learners and progress here will be gone.'}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <Button variant={mode === 'replace' ? 'danger' : 'primary'} disabled={busy} onClick={() => void confirm(mode)}>
              {mode === 'merge' ? 'Yes, merge' : 'Yes, replace'}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => setMode(null)}>
              Back
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
