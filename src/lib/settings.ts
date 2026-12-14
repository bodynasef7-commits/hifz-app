import { create } from 'zustand';
import { getKV, setKV } from './db';

export type Settings = {
  /** colour scheme: follow the phone, or force one */
  theme: 'system' | 'light' | 'dark';
  /** show short-vowel mistakes (not calibrated yet) */
  harakat: boolean;
  /** hide the words until they are recited */
  hideWhileReciting: boolean;
  /** colour words by how they went in past sessions */
  showHeat: boolean;
  /** stop listening after this much silence; 0 = never */
  endOnSilenceMs: number;
  dailyGoalWords: number;
  lastPage: number;
  onboarded: boolean;
};

const DEFAULTS: Settings = {
  theme: 'system',
  harakat: false,
  hideWhileReciting: true,
  showHeat: true,
  endOnSilenceMs: 0,
  dailyGoalWords: 300,
  lastPage: 1,
  onboarded: false,
};

type Store = Settings & { set: (p: Partial<Settings>) => void };

export const useSettings = create<Store>((set) => ({
  ...DEFAULTS,
  ...getKV<Partial<Settings>>('settings', {}),
  set: (p) =>
    set((s) => {
      const next = { ...s, ...p };
      const { set: _ignored, ...plain } = next;
      setKV('settings', plain);
      return next;
    }),
}));
