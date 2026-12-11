import React, {useState, useEffect} from 'react';
import {
  Alert,
  Linking
} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {NavigationBar} from 'expo-navigation-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';

import WelcomeScreen from './app/screens/WelcomeScreen';
import TestScreen from './app/screens/TestScreen';
import RingingScreen from './app/screens/RingingScreen';
import Settings from './app/screens/Settings';

import {
  prepareAlarmPermissions,
  convertTo24Hour
} from './app/screens/Notification';

import DawnAlarm from './modules/dawn-alarm/src';

const PUZZLE_TIMEOUT_MS = 130 * 1000;

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('Home');
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [is24Hour, setIs24Hour] = useState(false);
  const [alarmVolume, setAlarmVolume] = useState(1.0);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [alarms, setAlarms] = useState([]);
  const [alarmsLoaded, setAlarmsLoaded] = useState(false);

  // Handle links opened by tapping the Android alarm notification.
  useEffect(() => {
    const handleDeepLink = (url) => {
      console.log('Dawn received URL:', url);

      if (!url || !url.startsWith('dawn://alarm/ringing')) {
        return;
      }

      const query = url.split('?')[1] || '';
      const params = query.split('&');

      const sessionIdParam = params.find(param =>
        param.startsWith('sessionId=')
      );

      let sessionId = sessionIdParam
        ? decodeURIComponent(sessionIdParam.substring(10))
        : null;

      // Recover the active session if the URL has no session ID.
      if (!sessionId) {
        sessionId = DawnAlarm.getActiveSessionId();
      }

      if (!sessionId) {
        console.error('No active alarm session was found.');
        return;
      }

      console.log('Opening Ringing screen. Session ID:', sessionId);

      setCurrentSessionId(sessionId);
      setCurrentScreen('Ringing');

      try {
        DawnAlarm.startPuzzleTimeoutIfNeeded(
          sessionId,
          PUZZLE_TIMEOUT_MS,
          120 * 1000
        );
      } catch (error) {
        console.error('Unable to start puzzle:', error);
        Alert.alert(
          'Alarm error',
          'Unable to start the puzzle countdown.'
        );
      }
    };

    // Handle Dawn launching from a closed state.
    Linking.getInitialURL().then(handleDeepLink);

    // Handle Dawn already running.
    const subscription = Linking.addEventListener('url', event => {
      handleDeepLink(event.url);
    });

    return () => subscription.remove();
  }, []);

  const handleNewAlarm = async (
    timeString,
    alarmType,
    selectedDate,
    selectedDays,
    alarmName,
    soundId
  ) => {
    try {
      const id = Date.now().toString();

      const {hour, minute} = convertTo24Hour(timeString);

      // Only repeating alarms should contain weekdays.
      const daysToSchedule =
          alarmType === 'repeat' ? selectedDays : [];

      let dateMillis = null;

      // Calculate the exact date and time for one-time alarms.
      if (alarmType === 'once') {
          const scheduledDate = new Date(selectedDate);

          scheduledDate.setHours(hour, minute, 0, 0);

          if (scheduledDate.getTime() <= Date.now()) {
              throw new Error(
                  'Please select a future date and time.'
              );
          }

          dateMillis = scheduledDate.getTime();
      }

      if (alarmType === 'repeat' && daysToSchedule.length === 0) {
          throw new Error(
              'Please select at least one weekday for a repeating alarm.'
          );
      }

      const exactAlarmGranted = await prepareAlarmPermissions();

      if (!exactAlarmGranted) {
          throw new Error(
              'Exact alarm permission is required.'
          );
      }

      await DawnAlarm.scheduleDailyAlarm(
          hour,
          minute,
          id,
          daysToSchedule,
          dateMillis ?? null,
          alarmName,
          soundId || 'alarm',
          alarmVolume
      );

      const newAlarm = {
          id,
          name: alarmName,
          time: timeString,
          type: alarmType,
          date: selectedDate.toISOString(),
          days: daysToSchedule,
          soundId: soundId || 'alarm'
      };

      setAlarms(previous => [...previous, newAlarm]);

      return true;

    } catch (error) {
        Alert.alert('Error', error.message);
        return false;
    }
  };

  const handleDeleteAlarm = async (alarmId) => {
    try {
      await DawnAlarm.cancelScheduledAlarm(alarmId);

      setAlarms(previous =>
        previous.filter(item => item.id !== alarmId)
      );
    } catch (error) {
      Alert.alert('Unable to delete alarm.', error.message);
    }
  };

  useEffect(() => {
    const loadAlarms = async () => {
      try {
        const savedAlarms = await AsyncStorage.getItem('alarms');

        if (savedAlarms !== null) {
          setAlarms(JSON.parse(savedAlarms));
        }
      } catch (error) {
        console.error('Error loading alarms:', error);
      } finally {
        setAlarmsLoaded(true);
      }
    };

    loadAlarms();
  }, []);

  useEffect(() => {
    if (!alarmsLoaded) return;

    AsyncStorage.setItem('alarms', JSON.stringify(alarms))
      .catch(error => console.error('Error saving alarms:', error));
  }, [alarms, alarmsLoaded]);

  useEffect(() => {
    NavigationBar.setStyle('light');
  }, []);

  useEffect(() => {
    try {
      console.log('Native module test:', DawnAlarm.hello());
    } catch (error) {
      console.error('Native module test failed:', error);
    }
  }, []);

  useEffect(() => {
    const loadSettings = async () => {
      try {
          const savedSettings = await AsyncStorage.getItem('settings');

          if (savedSettings !== null) {
              const parsedSettings = JSON.parse(savedSettings);

              if (typeof parsedSettings.is24Hour === 'boolean') {
                  setIs24Hour(parsedSettings.is24Hour);
              }

              if (typeof parsedSettings.alarmVolume === 'number') {
                setAlarmVolume(
                    Math.max(0, Math.min(1, parsedSettings.alarmVolume))
                );
              }
          }
      } catch (error) {
          console.error('Error loading settings:', error);
      } finally {
          setSettingsLoaded(true);
      }
    };

    loadSettings();
  }, []);

  useEffect(() => {
    if (!settingsLoaded) return;

    const saveSettings = async () => {
      try {
          await AsyncStorage.setItem(
              'settings',
              JSON.stringify({
                  is24Hour: is24Hour,
                  alarmVolume: alarmVolume
              })
          );
      } catch (error) {
          console.error('Error saving settings:', error);
      }
    };

    saveSettings();
  }, [is24Hour, alarmVolume, settingsLoaded]);

  const handleDismissAlarm = () => {
    try {
      if (currentSessionId) {
        DawnAlarm.dismissAlarm(currentSessionId);
      }

      setCurrentSessionId(null);
      setCurrentScreen('Home');
    } catch (error) {
      Alert.alert('Unable to stop alarm.', error.message);
    }
  };

  const handleTryAgain = () => {
    try {
      if (currentSessionId) {
        DawnAlarm.pauseAlarmForPuzzle(
          currentSessionId,
          120 * 1000
        );
      }

      return true;
    } catch (error) {
      Alert.alert('Unable to restart puzzle', error.message);
      return false;
    }
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor="#000000" />

      <SafeAreaView style={{flex: 1, backgroundColor: '#000000'}}>
        {currentScreen === 'Home' && (
          <WelcomeScreen
            onNavigate={setCurrentScreen}
            is24Hour={is24Hour}
          />
        )}

        {currentScreen === 'Test' && (
          <TestScreen
            onNavigate={setCurrentScreen}
            alarms={alarms}
            onNewAlarm={handleNewAlarm}
            onDeleteAlarm={handleDeleteAlarm}
          />
        )}

        {currentScreen === 'Ringing' && (
          <RingingScreen
            sessionId={currentSessionId}
            onDismiss={handleDismissAlarm}
            onTryAgain={handleTryAgain}
          />
        )}

        {currentScreen === 'Settings' && (
          <Settings
            onNavigate={setCurrentScreen}
            is24Hour={is24Hour}
            setIs24Hour={setIs24Hour}
            alarmVolume={alarmVolume}
            setAlarmVolume={setAlarmVolume}
          />
        )}

      </SafeAreaView>
    </SafeAreaProvider>
  );
}