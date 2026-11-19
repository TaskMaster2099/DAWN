import { NativeModule, requireNativeModule } from 'expo';

declare class DawnAlarmModule extends NativeModule<{}> {
  hello(): string;
  startAlarm(): void;
  stopAlarm(): void;
  pauseAlarmForPuzzle(alarmId: string, delayMillis: number): void;
  getPuzzleTimeRemaining(alarmId: string): number;
  dismissAlarm(alarmId: string): void;
  scheduleDailyAlarm(hour: number, minute: number, alarmId: string): void;
  cancelScheduledAlarm(alarmId: string): void;
  startPuzzleTimeoutIfNeeded(
    alarmId: string,
    firstDelayMillis: number,
    retryDelayMillis: number
  ): number;
}

export default requireNativeModule<DawnAlarmModule>('dawn-alarm');