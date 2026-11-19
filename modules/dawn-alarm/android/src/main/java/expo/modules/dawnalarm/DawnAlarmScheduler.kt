package expo.modules.dawnalarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import java.util.Calendar

object DawnAlarmScheduler {

    private const val ACTION_DAILY_ALARM =
        "expo.modules.dawnalarm.DAILY_ALARM"

    private const val ACTION_PUZZLE_TIMEOUT =
        "expo.modules.dawnalarm.PUZZLE_TIMEOUT"

    private const val PREFS_NAME = "dawn_alarm_prefs"

    private fun timeoutDeadlineKey(alarmId: String): String {
        return "puzzle_timeout_$alarmId"
    }

    private fun puzzleAttemptKey(alarmId: String): String {
        return "puzzle_attempted_$alarmId"
    }

    fun scheduleDailyAlarm(
        context: Context,
        hour: Int,
        minute: Int,
        alarmId: String
    ) {
        require(hour in 0..23) { "Hour must be between 0 and 23." }
        require(minute in 0..59) { "Minute must be between 0 and 59." }

        val alarmManager =
            context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            !alarmManager.canScheduleExactAlarms()
        ) {
            throw SecurityException(
                "Dawn does not have permission to schedule exact alarms."
            )
        }

        val pendingIntent = createPendingIntent(
            context, alarmId, hour, minute
        )

        val triggerTime = getNextTriggerTime(hour, minute)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            alarmManager.setExactAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP,
                triggerTime,
                pendingIntent
            )
        } else {
            alarmManager.setExact(
                AlarmManager.RTC_WAKEUP,
                triggerTime,
                pendingIntent
            )
        }
    }

    fun cancelScheduledAlarm(context: Context, alarmId: String) {
        val alarmManager =
            context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        val pendingIntent = createPendingIntent(
            context, alarmId, 0, 0
        )

        alarmManager.cancel(pendingIntent)
        pendingIntent.cancel()
    }

    fun scheduleNextOccurrence(
        context: Context,
        alarmId: String,
        hour: Int,
        minute: Int
    ) {
        scheduleDailyAlarm(context, hour, minute, alarmId)
    }

    fun schedulePuzzleTimeout(
        context: Context,
        alarmId: String,
        delayMillis: Long
    ) {
        require(delayMillis > 0) {
            "Puzzle countdown must be greater than zero."
        }

        val alarmManager =
        context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            !alarmManager.canScheduleExactAlarms()
        ) {
            throw SecurityException(
               "Dawn does not have permission to schedule exact alarms."
            )
        }

        val intent = Intent(
            context,
            AlarmTimeoutReceiver::class.java
        ).apply {
            action = ACTION_PUZZLE_TIMEOUT
            data = Uri.parse("dawn://alarm/timeout/$alarmId")
            putExtra("alarmId", alarmId)
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            alarmId.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    PendingIntent.FLAG_IMMUTABLE
                } else {
                    0
                }
        )

        val triggerTime = System.currentTimeMillis() + delayMillis

        context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        ).edit()
            .putLong(timeoutDeadlineKey(alarmId), triggerTime)
            .apply()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            alarmManager.setExactAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP,
                triggerTime,
                pendingIntent
            )
        } else {
            alarmManager.setExact(
                AlarmManager.RTC_WAKEUP,
                triggerTime,
                pendingIntent
            )
        }
    }

    fun cancelPuzzleTimeout(context: Context, alarmId: String) {
        val alarmManager =
            context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        val intent = Intent(
            context,
            AlarmTimeoutReceiver::class.java
        ).apply {
            action = ACTION_PUZZLE_TIMEOUT
            data = Uri.parse("dawn://alarm/timeout/$alarmId")
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            alarmId.hashCode(),
            intent,
            PendingIntent.FLAG_NO_CREATE or
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    PendingIntent.FLAG_IMMUTABLE
                } else {
                    0
                }
        )

        if (pendingIntent != null) {
            alarmManager.cancel(pendingIntent)
            pendingIntent.cancel()
        }

        context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        ).edit()
            .remove(timeoutDeadlineKey(alarmId))
            .apply()
    }

    private fun createPendingIntent(
        context: Context,
        alarmId: String,
        hour: Int,
        minute: Int
    ): PendingIntent {
        val intent = Intent(context, DawnAlarmReceiver::class.java).apply {
            action = ACTION_DAILY_ALARM
            data = Uri.parse("dawn://alarm/$alarmId")
            putExtra("alarmId", alarmId)
            putExtra("hour", hour)
            putExtra("minute", minute)
        }

        val flags = PendingIntent.FLAG_UPDATE_CURRENT or
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PendingIntent.FLAG_IMMUTABLE
            } else {
                0
            }

        return PendingIntent.getBroadcast(
            context,
            alarmId.hashCode(),
            intent,
            flags
        )
    }

    private fun getNextTriggerTime(hour: Int, minute: Int): Long {
        val calendar = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, hour)
            set(Calendar.MINUTE, minute)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)

            if (timeInMillis <= System.currentTimeMillis()) {
                add(Calendar.DAY_OF_YEAR, 1)
            }
        }

        return calendar.timeInMillis
    }

    fun getPuzzleTimeRemaining(
        context: Context,
        alarmId: String
    ): Double {
        val deadline = context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        ).getLong(timeoutDeadlineKey(alarmId), 0L)

        if (deadline == 0L) return 0.0

        return maxOf(
            0L,
            deadline - System.currentTimeMillis()
        ).toDouble()
    }

    fun startPuzzleTimeoutIfNeeded(
        context: Context,
        alarmId: String,
        firstDelayMillis: Long,
        retryDelayMillis: Long
    ): Double {

        // If a countdown is already running, leave it alone.
        val remaining = getPuzzleTimeRemaining(context, alarmId)

        if (remaining > 0) {
            return remaining
        }

        val preferences = context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        )

        // Determine whether this alarm has already started a puzzle.
        val hasStarted = preferences.getBoolean(
            puzzleAttemptKey(alarmId),
            false
        )

        val duration = if (hasStarted) {
            retryDelayMillis
        } else {
            firstDelayMillis
        }

        // Schedule the appropriate timeout.
        schedulePuzzleTimeout(context, alarmId, duration)

        // Remember that this alarm has now started its first puzzle.
        preferences.edit()
            .putBoolean(puzzleAttemptKey(alarmId), true)
            .apply()

        return getPuzzleTimeRemaining(context, alarmId)
    }

    fun resetPuzzleAttempt(context: Context, alarmId: String) {
        context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        ).edit()
            .remove(puzzleAttemptKey(alarmId))
            .remove(timeoutDeadlineKey(alarmId))
            .apply()
    }
}