import Dexie, { type EntityTable } from 'dexie';
import type { SettingsRow } from './settings';
import type { Learner, StoredEvent } from './types';

export class FoundationDb extends Dexie {
  learners!: EntityTable<Learner, 'id'>;
  events!: EntityTable<StoredEvent, 'id'>;
  settings!: EntityTable<SettingsRow, 'key'>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      learners: 'id',
      events: '++id, learnerId, [learnerId+courseId], at',
      settings: 'key',
    });
  }
}
