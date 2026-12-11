
package expo.modules.dawnalarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import java.util.Calendar
import java.util.UUID

data class AlarmSession(
    val sessionId: String,
    val alarmIds: Set<String>,
    val isNewSession: Boolean
)

object DawnAlarmScheduler {

    private const val ACTION_DAILY_ALARM =
        "expo.modules.dawnalarm.DAILY_ALARM"

    private const val ACTION_PUZZLE_TIMEOUT =
        "expo.modules.dawnalarm.PUZZLE_TIMEOUT"

    private const val PREFS_NAME = "dawn_alarm_prefs"

    private const val KEY_ACTIVE_SESSION_ID = "active_session_id"

    private fun sessionAlarmsKey(sessionId: String) =
        "session_alarms_$sessionId"

    private fun timeoutDeadlineKey(sessionId: String) =
        "puzzle_timeout_$sessionId"

    private fun puzzleAttemptKey(sessionId: String) =
        "puzzle_attempted_$sessionId"

    // DAILY ALARM SCHEDULING

    fun scheduleDailyAlarm(
        context: Context,
        hour: Int,
        minute: Int,
        alarmId: String,
        days: IntArray,
        dateMillis: Long? = null,
        alarmName: String = "Alarm",
        soundId: String = "alarm",
        alarmVolume: Float = 1.0f
    ) {
        require(hour in 0..23) {
            "Hour must be between 0 and 23."
        }
        require(minute in 0..59) {
            "Minute must be between 0 and 59."
        }
        require(days.all { it in 0..6 } && days.distinct().size == days.size) {
            "Days must be unique values between 0 (Sunday) and 6 (Saturday)."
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

        val pendingIntent = createPendingIntent(
            context,
            alarmId,
            hour,
            minute,
            days,
            alarmName,
            soundId,
            alarmVolume
        )

        val triggerTime = getNextTriggerTime(hour, minute, days, dateMillis)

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

    fun cancelScheduledAlarm(
        context: Context,
        alarmId: String
    ) {
        val alarmManager =
            context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        val pendingIntent = createPendingIntent(
            context,
            alarmId,
            0,
            0,
            intArrayOf()
        )

        alarmManager.cancel(pendingIntent)
        pendingIntent.cancel()
    }

    fun scheduleNextOccurrence(
        context: Context,
        alarmId: String,
        hour: Int,
        minute: Int,
        days: IntArray,
        alarmName: String,
        soundId: String = "alarm",
        alarmVolume: Float = 1.0f
    ) {
        scheduleDailyAlarm(
            context,
            hour,
            minute,
            alarmId,
            days,
            alarmName = alarmName,
            soundId = soundId,
            alarmVolume = alarmVolume
        )
    }

    // ACTIVE PUZZLE SESSION

    @Synchronized
    fun registerAlarmOccurrence(
        context: Context,
        alarmId: String
    ): AlarmSession {
        val preferences = context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        )

        val existingSessionId =
            preferences.getString(KEY_ACTIVE_SESSION_ID, null)

        // An active session already exists. Add this alarm to it.
        if (existingSessionId != null) {
            val alarmIds = preferences.getStringSet(
                sessionAlarmsKey(existingSessionId),
                emptySet()
            )?.toMutableSet() ?: mutableSetOf()

            alarmIds.add(alarmId)

            preferences.edit()
                .putStringSet(
                    sessionAlarmsKey(existingSessionId),
                    alarmIds
                )
                .apply()

            return AlarmSession(
                sessionId = existingSessionId,
                alarmIds = alarmIds,
                isNewSession = false
            )
        }

        // No active session exists. Create a new one.
        val newSessionId = UUID.randomUUID().toString()
        val alarmIds = mutableSetOf(alarmId)

        preferences.edit()
            .putString(KEY_ACTIVE_SESSION_ID, newSessionId)
            .putStringSet(
                sessionAlarmsKey(newSessionId),
                alarmIds
            )
            .putBoolean(
                puzzleAttemptKey(newSessionId),
                false
            )
            .apply()

        return AlarmSession(
            sessionId = newSessionId,
            alarmIds = alarmIds,
            isNewSession = true
        )
    }

    fun getActiveSessionId(context: Context): String? {
        return context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        ).getString(KEY_ACTIVE_SESSION_ID, null)
    }

    fun getSessionAlarmIds(
        context: Context,
        sessionId: String
    ): Set<String> {
        return context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        ).getStringSet(
            sessionAlarmsKey(sessionId),
            emptySet()
        )?.toSet() ?: emptySet()
    }

    fun dismissSession(
        context: Context,
        sessionId: String
    ) {
        cancelPuzzleTimeout(context, sessionId)

        val preferences = context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        )

        val editor = preferences.edit()
            .remove(sessionAlarmsKey(sessionId))
            .remove(puzzleAttemptKey(sessionId))
            .remove(timeoutDeadlineKey(sessionId))

        // Only clear the active session if this is still the active one.
        if (
            preferences.getString(KEY_ACTIVE_SESSION_ID, null) ==
            sessionId
        ) {
            editor.remove(KEY_ACTIVE_SESSION_ID)
        }

        editor.apply()
    }

    // ---------------------------------------------------------
    // PUZZLE TIMEOUT
    // ---------------------------------------------------------

    fun schedulePuzzleTimeout(
        context: Context,
        sessionId: String,
        delayMillis: Long
    ) {
        check(getActiveSessionId(context) == sessionId) {
            "Cannot schedule a timeout for an inactive alarm session."
        }
        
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
            data = Uri.parse("dawn://alarm/timeout/$sessionId")
            putExtra("sessionId", sessionId)
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            sessionId.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    PendingIntent.FLAG_IMMUTABLE
                } else {
                    0
                }
        )

        val triggerTime =
            System.currentTimeMillis() + delayMillis

        context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        ).edit()
            .putLong(
                timeoutDeadlineKey(sessionId),
                triggerTime
            )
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

    fun cancelPuzzleTimeout(
        context: Context,
        sessionId: String
    ) {
        val alarmManager =
            context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        val intent = Intent(
            context,
            AlarmTimeoutReceiver::class.java
        ).apply {
            action = ACTION_PUZZLE_TIMEOUT
            data = Uri.parse("dawn://alarm/timeout/$sessionId")
        }

        val pendingIntent = PendingIntent.getBroadcast(
            context,
            sessionId.hashCode(),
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
            .remove(timeoutDeadlineKey(sessionId))
            .apply()
    }

    fun getPuzzleTimeRemaining(
        context: Context,
        sessionId: String
    ): Double {
        val deadline = context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        ).getLong(
            timeoutDeadlineKey(sessionId),
            0L
        )

        if (deadline == 0L) return 0.0

        return maxOf(
            0L,
            deadline - System.currentTimeMillis()
        ).toDouble()
    }

    fun startPuzzleTimeoutIfNeeded(
        context: Context,
        sessionId: String,
        firstDelayMillis: Long,
        retryDelayMillis: Long
    ): Double {
        check(getActiveSessionId(context) == sessionId) {
            "Cannot start a puzzle for an inactive alarm session."
        }

        // Preserve an existing countdown.
        val remaining = getPuzzleTimeRemaining(
            context,
            sessionId
        )

        if (remaining > 0) {
            return remaining
        }

        val preferences = context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        )

        val hasStarted = preferences.getBoolean(
            puzzleAttemptKey(sessionId),
            false
        )

        val duration = if (hasStarted) {
            retryDelayMillis
        } else {
            firstDelayMillis
        }

        schedulePuzzleTimeout(
            context,
            sessionId,
            duration
        )

        preferences.edit()
            .putBoolean(
                puzzleAttemptKey(sessionId),
                true
            )
            .apply()

        return getPuzzleTimeRemaining(
            context,
            sessionId
        )
    }

    // DAILY ALARM PENDING INTENT

    private fun createPendingIntent(
        context: Context,
        alarmId: String,
        hour: Int,
        minute: Int,
        days: IntArray,
        alarmName: String = "Alarm",
        soundId: String = "alarm",
        alarmVolume: Float = 1.0f
    ): PendingIntent {
        val intent = Intent(
            context,
            DawnAlarmReceiver::class.java
        ).apply {
            action = ACTION_DAILY_ALARM
            data = Uri.parse("dawn://alarm/$alarmId")
            putExtra("alarmId", alarmId)
            putExtra("hour", hour)
            putExtra("minute", minute)
            putExtra("days", days)
            putExtra("alarmName", alarmName)
            putExtra("soundId", soundId)
            putExtra("alarmVolume", alarmVolume)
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

    private fun getNextTriggerTime(
        hour: Int,
        minute: Int,
        days: IntArray,
        dateMillis: Long?
    ): Long {
        val now = System.currentTimeMillis()

        // Exact calendar date selected: one-time alarm.
        if (dateMillis != null) {
            require(days.isEmpty()) {
                "A one-time alarm cannot have repeating days."
            }

            require(dateMillis > now) {
                "The selected alarm date and time must be in the future."
            }

            return dateMillis
        }

        // No date and no days: next occurrence of the time.
        if (days.isEmpty()) {
            val calendar = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, hour)
                set(Calendar.MINUTE, minute)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)

                if (timeInMillis <= now) {
                    add(Calendar.DAY_OF_YEAR, 1)
                }
            }

            return calendar.timeInMillis
        }

        // Repeating alarm: find the next selected weekday.
        for (dayOffset in 0..6) {
            val candidate = Calendar.getInstance().apply {
                add(Calendar.DAY_OF_YEAR, dayOffset)
                set(Calendar.HOUR_OF_DAY, hour)
                set(Calendar.MINUTE, minute)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }

            val jsDay = candidate.get(Calendar.DAY_OF_WEEK) - 1

            if (
                jsDay in days &&
                candidate.timeInMillis > now
            ) {
                return candidate.timeInMillis
            }
        }

        throw IllegalStateException(
            "Could not find the next alarm occurrence."
        )
    }
}