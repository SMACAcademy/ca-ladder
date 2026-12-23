import { describe, expect, it } from 'vitest';
import { countdownCopy } from '@/ui/home/ExamCountdown';

describe('countdownCopy', () => {
  it('asks for a sitting when none is set', () => {
    expect(countdownCopy(undefined, 'foundation', '2026-10-21')).toEqual({ text: '', settingsLink: 'Set your exam date' });
  });

  it('counts the days to the first paper', () => {
    expect(countdownCopy('jan-2027', 'foundation', '2026-10-21')).toEqual({ text: '74 days to your exam', settingsLink: null });
    expect(countdownCopy('jan-2027', 'foundation', '2027-01-02')).toEqual({ text: '1 day to your exam', settingsLink: null });
  });

  it('wishes luck while the exams are under way', () => {
    expect(countdownCopy('jan-2027', 'foundation', '2027-01-03')).toEqual({ text: 'Your exams are under way. Good luck.', settingsLink: null });
    expect(countdownCopy('jan-2027', 'foundation', '2027-01-09')).toEqual({ text: 'Your exams are under way. Good luck.', settingsLink: null });
  });

  it('says when the dates are not announced', () => {
    expect(countdownCopy('sep-2027', 'foundation', '2026-10-21')).toEqual({ text: 'September 2027: dates to be announced', settingsLink: null });
  });

  it('once the sitting is over, asks for the next one', () => {
    expect(countdownCopy('jan-2027', 'foundation', '2027-01-10')).toEqual({ text: 'January 2027 is over.', settingsLink: 'Choose your next sitting.' });
  });

  it('asks again when the exam is not held at the sitting chosen for another exam', () => {
    expect(countdownCopy('jan-2027', 'final', '2026-12-23')).toEqual({ text: '', settingsLink: 'Set your exam date' });
    expect(countdownCopy('jan-2027', 'intermediate', '2026-12-23')).toEqual({ text: '10 days to your exam', settingsLink: null });
  });
});
