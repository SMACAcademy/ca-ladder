export interface UpdateNoticeState {
  /** Asks the waiting worker to take over; null until a new version is waiting. */
  apply: (() => void) | null;
  /** The learner chose "Later" for the version that is waiting now. */
  later: boolean;
}

export type UpdateNoticeAction = { type: 'ready'; apply: () => void } | { type: 'later' };

export const INITIAL_UPDATE_NOTICE: UpdateNoticeState = { apply: null, later: false };

/** A newer version arriving brings the notice back, even after "Later" was chosen for an older one. */
export function updateNoticeReducer(state: UpdateNoticeState, action: UpdateNoticeAction): UpdateNoticeState {
  switch (action.type) {
    case 'ready':
      return { apply: action.apply, later: false };
    case 'later':
      return { ...state, later: true };
  }
}

export function isNoticeVisible(state: UpdateNoticeState): boolean {
  return state.apply !== null && !state.later;
}
