import { isUnlocked } from '@/learning/ladder';
import type { Progress } from '@/learning/progress';
import type { OutlineTopic } from '@/ui/outline';
import { LevelNode } from './LevelNode';

/** The levels of a topic as a vertical, ordered ladder. */
export function LadderView({ topic, progress, unlockAll }: { topic: OutlineTopic; progress: Progress; unlockAll: boolean }) {
  const openLevelId = progress.openSession?.levelId;
  return (
    <ol aria-label={`Levels in ${topic.title}`} className="flex flex-col gap-3">
      {topic.levels.map((level) => (
        <LevelNode
          key={level.id}
          level={level}
          unlocked={isUnlocked(topic.levels, level.id, progress, unlockAll)}
          progress={progress}
          resume={openLevelId === level.id}
        />
      ))}
    </ol>
  );
}
