
import { NativeModule, requireNativeModule } from 'expo';

declare class DawnAlarmModule extends NativeModule<{}> {
  // Testing
  hello(): string;
  startAlarm(): void;
  stopAlarm(): void;

  // Session information
  getActiveSessionId(): string | null;
  getSessionAlarmIds(sessionId: string): string[];

  // Puzzle countdown
  startPuzzleTimeoutIfNeeded(
    sessionId: string,
    firstDelayMillis: number,
    retryDelayMillis: number
  ): number;

  getPuzzleTimeRemaining(sessionId: string): number;

  pauseAlarmForPuzzle(
    sessionId: string,
    delayMillis: number
  ): void;

  // Dismiss the entire session
  dismissAlarm(sessionId: string): void;

  // Daily alarm scheduling
  scheduleDailyAlarm(
    hour: number,
    minute: number,
    alarmId: string,
    days: number[],
    dateMillis: number | null,
    alarmName: string,
    soundId: string,
    alarmVolume: number
  ): Promise<void>;

  cancelScheduledAlarm(alarmId: string): void;
}

export default requireNativeModule<DawnAlarmModule>('dawn-alarm');