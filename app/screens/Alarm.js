import React, {useState} from 'react';
import {
    Text,
    StyleSheet,
    Pressable,
    View,
    Modal,
    TextInput,
    Platform,
    ScrollView
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAudioPlayer } from 'expo-audio';

const soundFiles = {
    alarm: require('../assets/audio/alarm.wav'),
    buzzer: require('../assets/audio/buzzer.mp3'),
    digit: require('../assets/audio/digit.mp3'),
    ring: require('../assets/audio/ring.mp3'),
    blip: require('../assets/audio/blip.mp3'),
    chime: require('../assets/audio/chime.mp3'),
    bit: require('../assets/audio/bit.mp3'),
    oasis: require('../assets/audio/oasis.mp3'),
    dreams: require('../assets/audio/dreams.mp3'),
    dawn: require('../assets/audio/dawn.mp3'),
};

// Function that handles alarm creation and input
function Alarm({setShowAlarm, onNewAlarm}) {
    const [alarmTime, setAlarmTime] = useState('')
    const [isInputVisible, setIsInputVisible] = useState(false)
    const [hour, setHour] = useState('')
    const [minute, setMinute] = useState('')
    const [period, setPeriod] = useState('AM')
    const [selectedDays, setSelectedDays] = useState([]);
    const [alarmType, setAlarmType] = useState('once');
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [alarmName, setAlarmName] = useState('');
    const [soundId, setSoundId] = useState('alarm');
    const [showSoundOptions, setShowSoundOptions] = useState(false);
    const previewPlayer = useAudioPlayer(null);

    const sounds = [
        {id: 'alarm', name: 'Alarm'},
        {id: 'buzzer', name: 'Buzzer'},
        {id: 'digit', name: 'Digital'},
        {id: 'ring', name: 'Ring'},
        {id: 'blip', name: 'Blip'},
        {id: 'chime', name: 'Chime'},
        {id: 'matrix', name: 'Matrix'},
        {id: 'bit', name: 'Bit'},
        {id: 'oasis', name: 'Oasis'},
        {id: 'dreams', name: 'Dreams'},
        {id: 'dawn', name: 'Dawn'}
    ];

    const handleCancel = () => {
        previewPlayer.pause();
        setShowSoundOptions(false);
        setShowAlarm(false);
    };

    const handleSetTime = () => {
        setIsInputVisible(true)
    }

    const days = [
        {label: 'S', value: 0},
        {label: 'M', value: 1},
        {label: 'T', value: 2},
        {label: 'W', value: 3},
        {label: 'T', value: 4},
        {label: 'F', value: 5},
        {label: 'S', value: 6}
    ];

    const toggleDay = (day) => {
        setSelectedDays(previous =>
            previous.includes(day)
                ? previous.filter(item => item !== day)
                : [...previous, day]
        );
    };

    const toggleEveryDay = () => {
        if (selectedDays.length === 7) {
            setSelectedDays([]);
        } else {
            setSelectedDays([0, 1, 2, 3, 4, 5, 6]);
        }
    };

    const handleDateChange = (event, date) => {
        if (date) {
            setSelectedDate(date);
        }

        if (Platform.OS === 'android') {
            setShowDatePicker(false);
        }
    };

    const formatSelectedDate = (date) => {
        return date.toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    // Confirm time input and format
    const handleConfirmTime = () => {
        if (!hour || !minute) {
            alert("Please enter both hours and minutes.")
            return
        } else if (parseInt(hour) < 1 || parseInt(hour) > 12 || !Number.isInteger(parseInt(hour))) {
            alert("Please enter a valid hour (1-12).")
            return
        } else if (parseInt(minute) < 0 || parseInt(minute) > 59 || !Number.isInteger(parseInt(minute))) {
            alert("Please enter a valid minute (0-59).")
            return
        }

        // Formatting
        const formattedHour = hour.padStart(2, '0')
        const formattedMinute = minute.padStart(2, '0')
        const finalTimeString = `${formattedHour}:${formattedMinute} ${period}`

        setAlarmTime(finalTimeString)
        setIsInputVisible(false)
    }

    const previewSound = (soundId) => {
        const soundFile = soundFiles[soundId];

        if (!soundFile) return;

        previewPlayer.replace(soundFile);
        previewPlayer.seekTo(0);
        previewPlayer.play();
    };

    // Save the alarm and close
    const handleSave = async () => {
        if (!alarmTime) {
            alert("Please set a time before saving.")
            return
        }

        const success = await onNewAlarm(
            alarmTime,
            alarmType,
            selectedDate,
            selectedDays,
            alarmName.trim() || 'Alarm',
            soundId
        );

        if (success) {
            setShowAlarm(false)
        }
    }

    // Screen rendering
    return(
        <View style={styles.container}>
            <Modal
                transparent={true}
                visible={isInputVisible}
                animationType="fade"
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalBox}>
                        <Text style={styles.modalTitle}>Set Time</Text>

                        <View style={styles.inputRow}>
                            <TextInput
                                style={styles.inputField}
                                placeholder="12"
                                placeholderTextColor="#888"
                                keyboardType="number-pad"
                                maxLength={2}
                                value={hour}
                                onChangeText={setHour}
                            />

                            <Text style={styles.colon}>:</Text>

                            <TextInput
                                style={styles.inputField}
                                placeholder="00"
                                placeholderTextColor="#888"
                                keyboardType="number-pad"
                                maxLength={2}
                                value={minute}
                                onChangeText={setMinute}
                            />

                            <View style={styles.periodContainer}>
                                <Pressable
                                    onPress={() => setPeriod('AM')}
                                    style={[styles.periodButton, period === 'AM' && styles.activePeriodButton]}
                                >
                                    <Text style={[styles.periodText, period === 'AM' && styles.activePeriodText]}>AM</Text>
                                </Pressable>
                                <Pressable
                                    onPress={() => setPeriod('PM')}
                                    style={[styles.periodButton, period === 'PM' && styles.activePeriodButton]}
                                >
                                    <Text style={[styles.periodText, period === 'PM' && styles.activePeriodText]}>PM</Text>
                                </Pressable>
                            </View>
                        </View>

                        <View style={styles.modalButtons}>
                            <Pressable
                                onPress={() => setIsInputVisible(false)}
                                style={({pressed}) => [
                                    styles.modalButton,
                                    {backgroundColor: pressed ? '#aaaaaa' : '#d2d2d2'}
                                ]}
                            >
                                <Text style={styles.modalButtonText}>Cancel</Text>
                            </Pressable>

                            <Pressable
                                onPress={handleConfirmTime}
                                style={({pressed}) => [
                                    styles.modalButton,
                                    {backgroundColor: pressed ? '#3c9b95' : '#4ecdc4'}
                                ]}
                            >
                                <Text style={[styles.modalButtonText, {color: '#fff'}]}>OK</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>

            <View style={styles.alarmIcon}>
                <Text style={styles.alarmText}>New Alarm</Text>

                <TextInput
                    style={styles.nameInput}
                    placeholder="Alarm name (e.g. Work)"
                    placeholderTextColor="#888"
                    value={alarmName}
                    onChangeText={setAlarmName}
                    maxLength={30}
                />

                <Pressable
                    onPress={handleSetTime}
                    style={({pressed}) => [
                        styles.setTimeIcon,
                        {backgroundColor: pressed ? '#aaaaaa' : '#d2d2d2'}
                    ]}
                >
                    <Text style={styles.setTimeText}>
                        {alarmTime ? alarmTime : "Set Time"}
                    </Text>
                </Pressable>

                <Pressable
                    style={({pressed}) => [
                        styles.soundSelector,
                        {backgroundColor: pressed ? '#d3d3d3' : '#eeeeee'}
                    ]}
                    onPress={() => setShowSoundOptions(true)}
                >
                    <Text style={styles.soundSelectorText}>
                        Sound: {sounds.find(sound => sound.id === soundId)?.name || 'Alarm'} ▼
                    </Text>
                </Pressable>

                <View style={styles.modeContainer}>
                    <Pressable
                        onPress={() => setAlarmType('once')}
                        style={[
                            styles.modeButton,
                            alarmType === 'once' && styles.selectedModeButton
                        ]}
                    >
                        <Text style={styles.modeText}>Once</Text>
                    </Pressable>

                    <Pressable
                        onPress={() => setAlarmType('repeat')}
                        style={[
                            styles.modeButton,
                            alarmType === 'repeat' && styles.selectedModeButton
                        ]}
                    >
                        <Text style={styles.modeText}>Repeat</Text>
                    </Pressable>
                </View>
                <Pressable
                    onPress={handleCancel}
                    style={({pressed}) => [
                        styles.cancelIcon,
                        {backgroundColor: pressed ? '#aaaaaa' : '#d2d2d2'}
                    ]}
                >
                    <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
                
                {alarmType === 'once' && (
                    <Pressable
                        onPress={() => setShowDatePicker(true)}
                        style={styles.dateButton}
                    >
                        <Text style={styles.dateButtonText}>
                            {formatSelectedDate(selectedDate)}
                        </Text>
                    </Pressable>
                )}

                {showDatePicker && alarmType === 'once' && (
                    <DateTimePicker
                        value={selectedDate}
                        mode="date"
                        display="default"
                        minimumDate={new Date(new Date().setHours(0, 0, 0, 0))}
                        onValueChange={handleDateChange}
                        onDismiss={() => setShowDatePicker(false)}
                    />
                )}
                {alarmType === 'repeat' && (
                    <>
                        <View style={styles.daysContainer}>
                            {days.map(day => {
                                const isSelected = selectedDays.includes(day.value);

                                return (
                                    <Pressable
                                        key={day.value}
                                        onPress={() => toggleDay(day.value)}
                                        style={[
                                            styles.dayButton,
                                            isSelected && styles.selectedDayButton
                                        ]}
                                    >
                                        <Text style={[
                                            styles.dayText,
                                            isSelected && styles.selectedDayText
                                        ]}>
                                            {day.label}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>

                        <Pressable
                            onPress={toggleEveryDay}
                            style={[
                                styles.everyDayButton,
                                selectedDays.length === 7 && styles.selectedDayButton
                            ]}
                        >
                            <Text style={[
                                styles.everyDayText,
                                selectedDays.length === 7 && styles.selectedDayText
                            ]}>
                                Every Day
                            </Text>
                        </Pressable>
                    </>
                )}
                <Pressable
                    onPress={handleSave}
                    style={({pressed}) => [
                        styles.saveIcon,
                        {backgroundColor: pressed ? '#aaaaaa' : '#d2d2d2'}
                    ]}
                >
                    <Text style={styles.saveText}>Save</Text>
                </Pressable>
            </View>

            <Modal
                visible={showSoundOptions}
                transparent={true}
                animationType="fade"
                onRequestClose={() => {
                    previewPlayer.pause();
                    setShowSoundOptions(false);
                }}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalBox, styles.soundModalBox]}>
                        <Text style={styles.modalTitle}>Choose Alarm Sound</Text>

                        <ScrollView style={styles.soundList}>
                            {sounds.map(sound => (
                                <View key={sound.id} style={styles.soundOption}>
                                    <Pressable
                                        style={styles.soundSelect}
                                        onPress={() => {
                                            previewPlayer.pause();
                                            setSoundId(sound.id);
                                            setShowSoundOptions(false);
                                        }}
                                    >
                                        <Text style={styles.soundOptionText}>
                                            {sound.name} {soundId === sound.id ? '✓' : ''}
                                        </Text>
                                    </Pressable>

                                    <Pressable
                                        style={({pressed}) => [
                                            styles.previewButton,
                                            {backgroundColor: pressed ? '#d3d3d3' : '#eeeeee'}
                                        ]}
                                        onPress={() => previewSound(sound.id)}
                                    >
                                        <Text style={styles.previewButtonText}>►</Text>
                                    </Pressable>
                                </View>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    )
}

// Preset graphical styles for components
const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999
    },
    alarmIcon: {
        width: 300,
        height: 500,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'flex-start',
        borderRadius: 10,
        paddingVertical: 20
    },
    alarmText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#000000',
        margin: 0
    },
    cancelIcon: {
        width: 100,
        height: 40,
        position: 'absolute',
        bottom: 15,
        left: 15,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 10
    },
    cancelText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#000000'
    },
    saveIcon: {
        width: 100,
        height: 40,
        position: 'absolute',
        bottom: 15,
        right: 15,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 10
    },
    saveText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#000000'
    },
    nameInput: {
        width: 200,
        height: 45,
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 10,
        paddingHorizontal: 10,
        color: '#000000',
        marginTop: 20
    },
    setTimeIcon: {
        width: 200,
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 10,
        marginTop: 20
    },
    setTimeText: {
        fontSize: 25,
        fontWeight: 'bold',
        color: '#000000'
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center'
    },
    modalBox: {
        width: 250,
        backgroundColor: '#fff',
        borderRadius: 10,
        padding: 20,
        alignItems: 'center'
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 20,
        color: '#000'
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 40
    },
    inputField: {
        width: 60,
        height: 60,
        borderColor: '#ccc',
        borderWidth: 2,
        borderRadius: 10,
        textAlign: 'center',
        fontSize: 25,
        fontWeight: 'bold',
        color: '#000',
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%'
    },
    colon: {
        fontSize: 30,
        fontWeight: 'bold',
        marginHorizontal: 10,
        color: '#000',
        bottom: 2.5
    },
    periodContainer: {
        marginLeft: 10,
        justifyContent: 'space-between',
        height: 60
    },
    periodButton: {
        width: 50,
        height: 25,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 10,
    },
    activePeriodButton: {
        backgroundColor: '#3c9b95',
    },
    periodText: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#000'
    },
    activePeriodText: {
        color: '#fff',
    },
    modalButton: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 10,
        marginHorizontal: 5
    },
    modalButtonText: {
        fontWeight: 'bold',
        fontSize: 20,
        color: '#000'
    },
    daysContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        width: '95%',
        gap: 5,
        marginTop: 20
    },
    dayButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#d2d2d2',
        justifyContent: 'center',
        alignItems: 'center'
    },
    selectedDayButton: {
        backgroundColor: '#3c9b95'
    },
    dayText: {
        color: '#000',
        fontSize: 15,
        fontWeight: 'bold'
    },
    selectedDayText: {
        color: '#fff'
    },
    modeContainer: {
        flexDirection: 'row',
        gap: 30,
        marginTop: 20
    },
    modeButton: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        backgroundColor: '#d2d2d2',
        borderRadius: 10
    },
    selectedModeButton: {
        backgroundColor: '#3c9b95'
    },
    modeText: {
        color: '#000',
        fontWeight: 'bold',
        fontSize: 16
    },
    dateButton: {
        width: 200,
        height: 40,
        backgroundColor: '#d2d2d2',
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 20
    },
    dateButtonText: {
        color: '#000',
        fontSize: 16,
        fontWeight: 'bold'
    },
    everyDayButton: {
        backgroundColor: '#d2d2d2',
        paddingVertical: 5,
        paddingHorizontal: 15,
        borderRadius: 10,
        marginTop: 15
    },
    everyDayText: {
        color: '#000',
        fontSize: 16,
        fontWeight: 'bold'
    },
    soundSelector: {
        padding: 12,
        borderRadius: 8,
        width: 200,
        marginTop: 10,
        alignItems: 'center',
    },
    soundSelectorText: {
        fontSize: 16,
        color: '#333333',
    },
    soundOption: {
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#eeeeee',
    },
    soundOptionText: {
        fontSize: 16,
        color: '#333333',
        textAlign: 'center',
    },
    soundOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
        paddingHorizontal: 30,
        borderBottomWidth: 1,
        borderBottomColor: '#eeeeee',
    },
    soundSelect: {
        flex: 1,
        paddingVertical: 4
    },
    previewButton: {
        paddingHorizontal: 8,
        borderRadius: 6,
    },
    previewButtonText: {
        fontSize: 24,
        color: '#555555',
    },
    soundModalBox: {
        maxHeight: '80%',
    },
    soundList: {
        width: '90%',
        flexShrink: 1,
    },
})

export default Alarm;