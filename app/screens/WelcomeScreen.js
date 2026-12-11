import React from 'react';
import {
    Image,
    StyleSheet,
    Text,
    View,
    Pressable
} from 'react-native';

import Clock from './Clock';

// Default home screen
function WelcomeScreen({onNavigate, is24Hour}) {

    // Navigation to different screens
    const handleLogin = () => {
        onNavigate('Test')
    };

    const handleSettings = () => {
        onNavigate('Settings')
    };

    // Screen rendering
    return (
        <View style={styles.background}>
            <View style={styles.logoContainer}>
                <Image style={styles.logo} source={require('../assets/favicon.png')}/>
                <Text style={{color: '#ffffff'}}>Wake Up Without Worries</Text>
            </View>
            <Clock use24Hour={is24Hour} />
            <Pressable
                onPress={handleLogin}
                style={({pressed}) => [
                    styles.loginButton,
                    {backgroundColor: pressed ? '#a2383d' : '#fc5c65'}
                ]}
            >
                <Text style={styles.loginText}>Alarms</Text>
            </Pressable>
            <Pressable
                onPress={handleSettings}
                style={({pressed}) => [
                    styles.settingsButton,
                    {backgroundColor: pressed ? '#4e4e4e' : '#777777'}
                ]}
            >
                <Text style={styles.settingsText}>⚙️</Text>
            </Pressable>
        </View>
    );
}

// Preset graphical styles for components
const styles = StyleSheet.create({
    background: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#000000'
    },
    loginButton: {
        position: 'absolute',
        width: '40%',
        height: 70,
        bottom: '5%',
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 10,
        margin: 10
    },
    loginText: {
        color: '#ffffff',
        fontWeight: 'bold',
        fontSize: 25
    },
    logo: {
        width: 100,
        height: 100,
    },
    logoContainer: {
        position: 'absolute',
        top: '5%',
        alignItems: 'center'
    },
    settingsButton: {
        position: 'absolute',
        top: 70,
        right: 10,
        width: 50,
        height: 50,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 10,
        margin: 10
    },
    settingsText: {
        fontSize: 30
    },
})

export default WelcomeScreen;