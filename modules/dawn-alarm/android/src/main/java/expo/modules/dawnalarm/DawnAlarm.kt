
package expo.modules.dawnalarm

import android.content.Intent
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class DawnAlarm : Module() {

    override fun definition() = ModuleDefinition {

        Name("dawn-alarm")

        Function("hello") {
            "Hello from Dawn's native Android module!"
        }

        // TESTING

        Function("startAlarm") {
            val context = appContext.reactContext
                ?: throw Exception("React context is unavailable")

            val intent = Intent(
                context,
                DawnAlarmService::class.java
            )

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }

            Unit
        }

        Function("stopAlarm") {
            val context = appContext.reactContext
                ?: throw Exception("React context is unavailable")

            val intent = Intent(
                context,
                DawnAlarmService::class.java
            ).apply {
                action = DawnAlarmService.ACTION_STOP
            }

            context.startService(intent)

            Unit
        }

        // SESSION INFORMATION

        Function("getActiveSessionId") {
            val context = appContext.reactContext
                ?: throw Exception("React context is unavailable")

            DawnAlarmScheduler.getActiveSessionId(context)
        }

        Function("getSessionAlarmIds") {
            sessionId: String ->

            val context = appContext.reactContext
                ?: throw Exception("React context is unavailable")

            DawnAlarmScheduler.getSessionAlarmIds(
                context,
                sessionId
            ).toList()
        }

        // PUZZLE COUNTDOWN

        Function("startPuzzleTimeoutIfNeeded") {
            sessionId: String,
            firstDelayMillis: Double,
            retryDelayMillis: Double ->

            val context = appContext.reactContext
                ?: throw Exception("React context is unavailable")

            // Start or preserve the session countdown.
            val remaining =
                DawnAlarmScheduler.startPuzzleTimeoutIfNeeded(
                    context,
                    sessionId,
                    firstDelayMillis.toLong(),
                    retryDelayMillis.toLong()
                )

            // Pause the sound without scheduling another timeout.
            val intent = Intent(
                context,
                DawnAlarmService::class.java
            ).apply {
                action = DawnAlarmService.ACTION_PAUSE
                putExtra("sessionId", sessionId)
            }

            context.startService(intent)

            remaining
        }

        Function("getPuzzleTimeRemaining") {
            sessionId: String ->

            val context = appContext.reactContext
                ?: throw Exception("React context is unavailable")

            DawnAlarmScheduler.getPuzzleTimeRemaining(
                context,
                sessionId
            )
        }

        Function("pauseAlarmForPuzzle") {
            sessionId: String,
            delayMillis: Double ->

            val context = appContext.reactContext
                ?: throw Exception("React context is unavailable")

            // Schedule the retry countdown.
            DawnAlarmScheduler.schedulePuzzleTimeout(
                context,
                sessionId,
                delayMillis.toLong()
            )

            // Pause the alarm audio.
            val intent = Intent(
                context,
                DawnAlarmService::class.java
            ).apply {
                action = DawnAlarmService.ACTION_PAUSE
                putExtra("sessionId", sessionId)
            }

            context.startService(intent)

            Unit
        }

        // DISMISS SESSION

        Function("dismissAlarm") {
            sessionId: String ->

            val context = appContext.reactContext
                ?: throw Exception("React context is unavailable")

            // Clear every alarm associated with this session.
            DawnAlarmScheduler.dismissSession(
                context,
                sessionId
            )

            // Stop the shared alarm service.
            val intent = Intent(
                context,
                DawnAlarmService::class.java
            ).apply {
                action = DawnAlarmService.ACTION_STOP
                putExtra("sessionId", sessionId)
            }

            context.startService(intent)

            Unit
        }

        // DAILY ALARM SCHEDULING

        AsyncFunction("scheduleDailyAlarm") {
            hour: Int,
            minute: Int,
            alarmId: String,
            days: List<Int>,
            dateMillis: Double?,
            alarmName: String,
            soundId: String,
            alarmVolume: Double ->

            val context = appContext.reactContext
                ?: throw Exception("React context is unavailable")

            DawnAlarmScheduler.scheduleDailyAlarm(
                context,
                hour,
                minute,
                alarmId,
                days.toIntArray(),
                dateMillis?.toLong(),
                alarmName,
                soundId,
                alarmVolume.coerceIn(0.0, 1.0).toFloat()
            )

            Unit
        }

        Function("cancelScheduledAlarm") {
            alarmId: String ->

            val context = appContext.reactContext
                ?: throw Exception("React context is unavailable")

            DawnAlarmScheduler.cancelScheduledAlarm(
                context,
                alarmId
            )

            Unit
        }
    }
}