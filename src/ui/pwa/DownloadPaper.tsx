'use client';

import { useEffect, useState } from 'react';
import type { CourseId } from '@/content/types';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { courseTitle } from '@/ui/outline';
import { allSaved, courseTopicIds, downloadFiles, offlinePacksHere, paperUrls, savedPapers, type DownloadProgress } from './offlinePacks';

type Status =
  | { kind: 'checking' }
  /** No offline download here: no service worker support, or no list of topic chunks (a development server). */
  | { kind: 'unavailable' }
  | { kind: 'ready'; urls: string[]; saved: boolean; error: string | null }
  | { kind: 'downloading'; urls: string[]; progress: DownloadProgress | null };

const NOT_READY = 'Offline download is not ready yet. Open the app once with a connection, then try again.';
const SOME_FAILED = 'Some files could not be downloaded. Check your connection and try again.';
const STOPPED = 'The download stopped. Check your connection and try again.';

/** What the device holds of the paper, with `error` to show beside it. */
async function readStatus(courseId: CourseId, error: string | null = null): Promise<Status> {
  const packs = await offlinePacksHere();
  if (!packs) return { kind: 'unavailable' };
  try {
    const urls = paperUrls(packs, courseTopicIds(courseId));
    // Downloaded: recorded by the worker, and every file still on the device.
    const saved = (await savedPapers()).includes(courseId) && (await allSaved(urls));
    return { kind: 'ready', urls, saved, error };
  } catch {
    return { kind: 'unavailable' };
  }
}

/** Whether papers can be downloaded for offline use here; null while that is being checked. */
export function useOfflineDownloadAvailable(): boolean | null {
  const [available, setAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    void offlinePacksHere().then((packs) => live && setAvailable(packs !== null));
    return () => {
      live = false;
    };
  }, []);
  return available;
}

/**
 * "Download <paper> for offline use": saves the code of every topic in the course through the
 * service worker, shows progress, and shows "Downloaded" once every file is on the device. Shows
 * nothing where offline download is not possible. With `cardTitle` it stands in its own card.
 */
export function DownloadPaper({ courseId, cardTitle }: { courseId: CourseId; cardTitle?: string }) {
  const title = courseTitle(courseId);
  const [status, setStatus] = useState<Status>({ kind: 'checking' });

  // Looks in the device's caches once the screen is shown.
  useEffect(() => {
    let live = true;
    void readStatus(courseId).then((next) => live && setStatus(next));
    return () => {
      live = false;
    };
  }, [courseId]);

  async function download(urls: string[]) {
    const worker = navigator.serviceWorker.controller;
    if (!worker) {
      setStatus({ kind: 'ready', urls, saved: false, error: NOT_READY });
      return;
    }
    setStatus({ kind: 'downloading', urls, progress: null });
    try {
      const failed = await downloadFiles(worker, courseId, urls, (progress) => setStatus({ kind: 'downloading', urls, progress }));
      setStatus(await readStatus(courseId, failed.length > 0 ? SOME_FAILED : null));
    } catch (error) {
      console.error('Could not download the paper.', error);
      setStatus(await readStatus(courseId, STOPPED));
    }
  }

  if (status.kind === 'checking' || status.kind === 'unavailable' || courseTopicIds(courseId).length === 0) return null;

  const saved = status.kind === 'ready' && status.saved;
  const progress = status.kind === 'downloading' ? status.progress : null;
  const message =
    status.kind === 'downloading'
      ? progress
        ? `Downloading ${title}: ${progress.done} of ${progress.total} files`
        : `Downloading ${title}…`
      : saved
        ? `Downloaded. ${title} works on this device without a connection.`
        : `${title} is not on this device yet. Download it to use every topic without a connection.`;

  const content = (
    <div className={`flex flex-col gap-3 ${cardTitle ? 'mt-2' : ''}`}>
      <p role="status" className={saved ? 'font-medium' : 'text-muted'}>
        {message}
      </p>
      {status.kind === 'downloading' ? (
        <progress
          className="h-2 w-full accent-accent"
          aria-label={`Downloading ${title}`}
          max={progress?.total ?? 1}
          {...(progress ? { value: progress.done } : {})}
        />
      ) : null}
      {status.kind === 'ready' && status.error ? (
        <p role="alert" className="font-medium text-danger">
          {status.error}
        </p>
      ) : null}
      {status.kind === 'ready' && !saved ? (
        <Button variant="secondary" onClick={() => void download(status.urls)}>
          Download {title} for offline use
        </Button>
      ) : null}
    </div>
  );
  return cardTitle ? <Card title={cardTitle}>{content}</Card> : content;
}
