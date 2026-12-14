import { requireOptionalNativeModule, type EventSubscription } from 'expo-modules-core';

export type HeardToken = { id: number; name: string; firstMs: number; lastMs: number; confidence: number };

export type ChunkEvent = {
  take: number;
  index: number;
  /** tokens[0] replaces the take's token at this index; everything after it is replaced too */
  base: number;
  tokens: HeardToken[];
  /** how many leading tokens of the take will not change */
  settled: number;
  isFinal: boolean;
  speech: boolean;
  endMs: number;
};

export type SessionEvent = {
  take: number;
  type: 'speechStarted' | 'speechEnded' | 'interrupted' | 'resumed' | 'backendChanged' | 'ended' | 'other';
  reason?: string;
  error?: string;
  atMs?: number;
  silenceMs?: number;
};

export type PrepareResult = {
  version: string;
  backend: string;
  blank: number;
  wordBar: number;
  tokenNames: string[];
  hasReference: boolean;
};

export type ReferenceWord = { units: number[]; forms: number[][]; stoppableAfter: boolean };

type NativeModule = {
  isAvailable(): boolean;
  configure(key: string): void;
  prepare(): Promise<PrepareResult>;
  ayahWords(surah: number, ayah: number): Promise<ReferenceWord[]>;
  start(endOnSilenceMs: number | null): Promise<number>;
  stop(): Promise<void>;
  cancel(): Promise<void>;
  addListener(event: 'onChunk', listener: (e: ChunkEvent) => void): EventSubscription;
  addListener(event: 'onEvent', listener: (e: SessionEvent) => void): EventSubscription;
  addListener(event: 'onProgress', listener: (e: { done: number; total: number }) => void): EventSubscription;
};

/** null when the native module is not in this build (Expo Go, web, tests) */
export const Recitation = requireOptionalNativeModule<NativeModule>('Recitation');

/** "source_end" (Android) and "sourceEnd" (iOS) both become "sourceEnd" */
export function normalizeReason(r?: string): string | undefined {
  return r?.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
}
