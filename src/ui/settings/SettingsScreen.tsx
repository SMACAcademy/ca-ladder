'use client';

import { useId, useState, type FormEvent } from 'react';
import type { DeviceSettings, Learner, Skin } from '@/storage';
import { DISCLAIMER_SHORT, DISCLAIMER_URL, REPO_URL, reportMistakeUrl } from '@/ui/about';
import { Button, ButtonLink } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { ChoiceGroup, type Choice } from '@/ui/components/ChoiceGroup';
import { useToast } from '@/ui/components/Toast';
import { Toggle } from '@/ui/components/Toggle';
import { useOptimisticValue } from '@/ui/components/useOptimisticValue';
import { checkNickname, GOAL_OPTIONS, goalValue, goalXp, NICKNAME_MAX } from '@/ui/learners/learnerFields';
import { courseById, courseTitle, getOutline, topicsOf } from '@/ui/outline';
import { examOf, EXAMS } from '@/content/exams';
import type { CourseId } from '@/content/types';
import { DownloadPaper, useOfflineDownloadAvailable } from '@/ui/pwa/DownloadPaper';
import { routes } from '@/ui/routes';
import { usePageTitle } from '@/ui/shell/TopBar';
import { switchCourse } from '@/ui/store/actions';
import { useLearner, useSettings, useStore } from '@/ui/store/StoreProvider';
import { toSkin } from '@/ui/theme/themeScript';
import { useTheme } from '@/ui/theme/useTheme';
import { BackupSection } from './BackupSection';
import { ExamSittingChoice } from './ExamSittingChoice';
import { LearnerDangerZone } from './LearnerDangerZone';

const SKIN_OPTIONS: readonly Choice<Skin>[] = [
  { value: 'quantmaster', label: 'QuantMaster', preview: <SkinSwatch skin="quantmaster" /> },
  { value: 'lumen', label: 'Lumen', preview: <SkinSwatch skin="lumen" /> },
];

const THEME_OPTIONS: readonly Choice<DeviceSettings['theme']>[] = [
  { value: 'system', label: 'Follow device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const MOTION_OPTIONS: readonly Choice<DeviceSettings['reducedMotion']>[] = [
  { value: 'system', label: 'Follow device' },
  { value: 'on', label: 'Always reduce motion' },
];

/** Runs a write and reports a failure; the screen refreshes itself through the store's notifications. */
function useSave() {
  const toast = useToast();
  return async (write: () => Promise<unknown>, done?: string): Promise<boolean> => {
    try {
      await write();
      if (done) toast.show(done);
      return true;
    } catch (err) {
      console.error(err);
      toast.show('That change could not be saved. Try again.', 'error');
      return false;
    }
  };
}

export function SettingsScreen() {
  const learner = useLearner();
  usePageTitle('Settings');
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Settings</h1>
      {/* From 1024 px the groups flow into two columns, each kept whole. */}
      <div className="flex flex-col gap-4 lg:block lg:columns-2 lg:gap-6 lg:[&>*]:mb-6 lg:[&>*]:break-inside-avoid">
        {learner ? (
          <>
            <LearnerSection learner={learner} />
            <ExamSection learner={learner} />
          </>
        ) : (
          <Card title="Learner">
            <p className="mt-1 text-muted">No learner is chosen on this device yet.</p>
            <ButtonLink href={routes.learners} className="mt-3">
              Choose or create a learner
            </ButtonLink>
          </Card>
        )}
        <DisplaySection />
        <PracticeSection />
        <OfflineSection courseId={learner?.courseId ?? 'A'} />
        <BackupSection />
        <AboutSection />
        {learner ? <LearnerDangerZone learner={learner} /> : null}
      </div>
    </div>
  );
}

function LearnerSection({ learner }: { learner: Learner }) {
  const store = useStore();
  const save = useSave();
  const id = useId();
  const [course, pickCourse] = useOptimisticValue(learner.courseId);

  return (
    <Card title={`Learner: ${learner.nickname}`}>
      <div className="mt-4 flex flex-col gap-5">
        {/* Keyed so the field resets when another learner becomes active. */}
        <NicknameField key={learner.id} learner={learner} />

        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-course`} className="font-semibold">
            Paper
          </label>
          <select
            id={`${id}-course`}
            value={course}
            onChange={(e) => {
              const next = getOutline().courses.find((c) => c.id === e.target.value);
              if (!next) return;
              pickCourse(next.id, () => save(() => switchCourse(store, learner, next.id), `Paper switched to ${next.title}.`));
            }}
            aria-describedby={`${id}-course-hint`}
            className="min-h-11 rounded-xl border border-control bg-surface px-3 py-2 text-base"
          >
            {EXAMS.map((exam) => (
              <optgroup key={exam.id} label={exam.title}>
                {exam.papers.map((c) => (
                  <option key={c} value={c}>
                    {courseTitle(c)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <p id={`${id}-course-hint`} className="text-sm text-muted">
            Progress in each paper is kept when switching.
          </p>
        </div>

        <ChoiceGroup
          legend="Daily goal"
          options={GOAL_OPTIONS}
          value={goalValue(learner.dailyGoalXp)}
          onChange={(v) => save(() => store.updateLearner(learner.id, { dailyGoalXp: goalXp(v) }))}
          columns={2}
        />

        <ButtonLink href={routes.learners} variant="secondary">
          Switch or add learners
        </ButtonLink>
        <ButtonLink href={routes.progress} variant="secondary">
          Your progress
        </ButtonLink>
      </div>
    </Card>
  );
}

function ExamSection({ learner }: { learner: Learner }) {
  const store = useStore();
  const save = useSave();
  return (
    <Card title="Your exam">
      <div className="mt-4">
        <ExamSittingChoice
          examId={examOf(learner.courseId).id}
          value={learner.examSitting}
          onChange={(examSitting) => save(() => store.updateLearner(learner.id, { examSitting }))}
        />
      </div>
    </Card>
  );
}

function NicknameField({ learner }: { learner: Learner }) {
  const store = useStore();
  const save = useSave();
  const id = useId();
  const [value, setValue] = useState(learner.nickname);
  const [error, setError] = useState<string | null>(null);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const checked = checkNickname(value);
    if (!checked.ok) {
      setError(checked.message);
      return;
    }
    setError(null);
    setValue(checked.nickname);
    if (checked.nickname !== learner.nickname) {
      void save(() => store.updateLearner(learner.id, { nickname: checked.nickname }), 'Nickname saved.');
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-1">
      <label htmlFor={`${id}-nick`} className="font-semibold">
        Nickname
      </label>
      <div className="flex gap-2">
        <input
          id={`${id}-nick`}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={NICKNAME_MAX}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-nick-error` : undefined}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-control bg-surface px-3 py-2 text-base"
        />
        <Button type="submit" variant="secondary">
          Save
        </Button>
      </div>
      {error ? (
        <p id={`${id}-nick-error`} className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </form>
  );
}

function DisplaySection() {
  const settings = useSettings();
  const store = useStore();
  const save = useSave();
  const set = (patch: Partial<DeviceSettings>) => save(() => store.setSettings(patch));

  return (
    <Card title="Display and sound">
      <div className="mt-4 flex flex-col gap-5">
        <ChoiceGroup legend="Look" options={SKIN_OPTIONS} value={toSkin(settings.skin)} onChange={(skin) => set({ skin })} />
        <ChoiceGroup legend="Theme" options={THEME_OPTIONS} value={settings.theme} onChange={(theme) => set({ theme })} />
        <ChoiceGroup
          legend="Motion"
          options={MOTION_OPTIONS}
          value={settings.reducedMotion}
          onChange={(reducedMotion) => set({ reducedMotion })}
        />
        <div className="flex flex-col divide-y divide-divider">
          <Toggle
            label="Celebrations"
            description="A short celebration when a level is passed."
            checked={settings.celebrations}
            onChange={(celebrations) => set({ celebrations })}
          />
          {/*
            Nothing plays audio yet, so the switch is shown off and cannot be changed. The stored
            `sound` setting is left as it is for when sounds arrive.
          */}
          <Toggle
            label="Sound"
            description="Coming soon: sounds for right and wrong answers."
            checked={false}
            disabled
            onChange={() => undefined}
          />
        </div>
      </div>
    </Card>
  );
}

/** A small picture of a look in the current mode: its page, heading type and accent hues. */
function SkinSwatch({ skin }: { skin: Skin }) {
  const { resolvedTheme } = useTheme();
  return (
    // The swatch carries its own skin and mode, so tokens.css gives it that look's colours and fonts.
    <span
      data-skin={skin}
      data-theme={resolvedTheme}
      className="flex h-10 w-20 items-center justify-between rounded-lg border border-divider bg-bg bg-(image:--bg-image) px-2 text-fg"
    >
      <span className="font-display text-base leading-none font-semibold">Aa</span>
      <span className="flex gap-1">
        <span className="size-2.5 rounded-full bg-accent" />
        <span className="size-2.5 rounded-full bg-learn" />
        <span className="size-2.5 rounded-full bg-correct" />
      </span>
    </span>
  );
}

/** What the app is, the disclaimer, and where to report a mistake or read the code and licences. */
function AboutSection() {
  const link = 'font-medium text-accent underline underline-offset-4';
  return (
    <Card title="About and disclaimer">
      <p className="mt-1 text-muted">{DISCLAIMER_SHORT}</p>
      <ul className="mt-3 flex flex-col gap-2">
        <li>
          <a href={reportMistakeUrl()} target="_blank" rel="noopener noreferrer" className={link}>
            Report a mistake
          </a>{' '}
          <span className="text-muted">with your evidence, so it can be fixed for everyone</span>
        </li>
        <li>
          <a href={DISCLAIMER_URL} target="_blank" rel="noopener noreferrer" className={link}>
            Read the full disclaimer
          </a>
        </li>
        <li>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={link}>
            Source code and licences
          </a>{' '}
          <span className="text-muted">(code MIT, content CC BY-NC-SA 4.0)</span>
        </li>
      </ul>
    </Card>
  );
}

/** The papers of the exam in use, each with its offline download. */
function OfflineSection({ courseId }: { courseId: CourseId }) {
  const available = useOfflineDownloadAvailable();
  const papers = examOf(courseId).papers.flatMap((id) => courseById(id) ?? []).filter((c) => topicsOf(c).length > 0);
  return (
    <Card title="Offline">
      {available === false ? (
        <p className="mt-1 text-muted">Offline download is available in the installed app or a supporting browser.</p>
      ) : (
        <>
          {/* Shown while the check runs too, so the card is never a bare title. */}
          <p className="mt-1 text-muted">
            Every topic you open is kept on this device. Download a whole paper to use it without a connection.
          </p>
          {available ? (
            <div className="mt-4 flex flex-col gap-5">
              {papers.map((c) => (
                <DownloadPaper key={c.id} courseId={c.id} />
              ))}
            </div>
          ) : null}
        </>
      )}
    </Card>
  );
}

function PracticeSection() {
  const settings = useSettings();
  const store = useStore();
  const save = useSave();
  const set = (patch: Partial<DeviceSettings>) => save(() => store.setSettings(patch));

  return (
    <Card title="Practice">
      <div className="mt-2 flex flex-col divide-y divide-divider">
        <Toggle
          label="Challenge timer"
          description="A countdown on challenge levels. Turn it off to answer at your own pace."
          checked={settings.challengeTimer}
          onChange={(challengeTimer) => set({ challengeTimer })}
        />
        <Toggle
          label="Unlock all levels"
          description="Open every level on this device without passing the one before it."
          checked={settings.unlockAll}
          onChange={(unlockAll) => set({ unlockAll })}
        />
      </div>
    </Card>
  );
}
