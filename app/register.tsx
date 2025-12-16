import { PlatformType } from "@/constants/PlatformEnum";
import { spacing } from "@/constants/responsive";
import { useAuth } from "@/hooks/useAuth";
import AntDesign from '@expo/vector-icons/AntDesign';
import Fontisto from '@expo/vector-icons/Fontisto';
import DateTimePicker from '@react-native-community/datetimepicker';
import { BlurView } from 'expo-blur';
import { ImageBackground } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Link, useRouter } from "expo-router";
import { StatusBar } from 'expo-status-bar';
import { useState } from "react";
import { Image, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Toast from 'react-native-toast-message';

const bgImage = require('@/assets/images/bglogin.jpg');

export const getPlatformEnum = () => {
    switch (Platform.OS) {
        case "android":
            return PlatformType.ANDROID;
        case "ios":
            return PlatformType.IOS;
        case "web":
            return PlatformType.WEB;
        default:
            return PlatformType.WEB;
    }
};

export default function RegisterScreen() {
    const router = useRouter();
    const { loading, registerUser } = useAuth();
    const [avatarUri, setAvatarUri] = useState<string | null>(null);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [nickname, setNickname] = useState('');
    const [dob, setDob] = useState('');
    const [dobDate, setDobDate] = useState<Date>(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [address, setAddress] = useState('');
    const [phone, setPhone] = useState('');

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'] as any,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled) {
            setAvatarUri(result.assets[0].uri);
        }
    };

    // Format date for display (DD/MM/YYYY)
    const formatDate = (date: Date): string => {
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    // Format date for API (ISO-8601)
    const formatDateForAPI = (date: Date): string => {
        const dateOnly = new Date(date);
        dateOnly.setHours(0, 0, 0, 0);
        return dateOnly.toISOString();
    };

    const onDateChange = (event: any, selectedDate?: Date) => {
        if (Platform.OS === 'android') {
            setShowDatePicker(false);
            if (event.type === 'set' && selectedDate) {
                setDobDate(selectedDate);
                setDob(formatDate(selectedDate));
            }
        } else {
            if (selectedDate) {
                setDobDate(selectedDate);
            }
        }
    };

    const confirmDate = () => {
        setDob(formatDate(dobDate));
        setShowDatePicker(false);
    };

    const handleRegister = async () => {
        if (!email || !password || !fullName) {
            Toast.show({
                type: 'error',
                text1: 'Missing Fields',
                text2: 'Please fill in email, password, and full name.'
            });
            return;
        }

        try {
            const formData = {
                email,
                password,
                fullName,
                nickName: nickname,
                dob: dob ? formatDateForAPI(dobDate) : undefined,
                address: address || undefined,
                phone: phone || undefined,
            };
            await registerUser(formData, avatarUri);
            Toast.show({
                type: 'success',
                text1: 'Welcome Aboard!',
                text2: 'Registration successful! Please log in.',
                onHide: () => router.replace('/login'),
            });
        } catch (error: any) {
            console.error('Registration error:', error);
            const errorMessage = error.message || "An unexpected error occurred.";
            Toast.show({
                type: 'error',
                text1: 'Registration Failed',
                text2: errorMessage
            });
        }
    };


    return (
        <SafeAreaProvider>
            <StatusBar style="light" />
            <ImageBackground source={bgImage} contentFit="cover" style={styles.backgroundImage}>
                <View style={styles.overlay} />
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    style={styles.container}
                >
                    <View style={styles.header}>
                        <Link href="/login" asChild>
                            <TouchableOpacity style={styles.signInButton}>
                                <AntDesign name="arrow-left" size={16} color="white" />
                                <Text style={styles.signInText}>Sign In</Text>
                            </TouchableOpacity>
                        </Link>
                    </View>

                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={styles.mainContent}>
                            <View style={styles.titleContainer}>
                                <Text style={styles.title}>Create Account</Text>
                                <Text style={styles.subtitle}>Join our community of food lovers</Text>
                            </View>

                            <BlurView intensity={80} tint="dark" style={styles.glassCard}>
                                <View style={styles.avatarContainer}>
                                    <TouchableOpacity onPress={pickImage} style={styles.avatarPicker} activeOpacity={0.8}>
                                        {avatarUri ? (
                                            <Image source={{ uri: avatarUri }} style={styles.avatar} />
                                        ) : (
                                            <View style={styles.avatarPlaceholder}>
                                                <AntDesign name="camera" size={32} color="rgba(255,255,255,0.5)" />
                                                <Text style={styles.avatarPlaceholderText}>Add Photo</Text>
                                            </View>
                                        )}
                                        <View style={styles.editBadge}>
                                            <AntDesign name="plus" size={12} color="white" />
                                        </View>
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.formContainer}>
                                    <View style={styles.inputGroup}>
                                        <View style={styles.inputWrapper}>
                                            <Fontisto name="email" size={20} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Email Address *"
                                                placeholderTextColor="rgba(255,255,255,0.5)"
                                                keyboardType="email-address"
                                                autoCapitalize="none"
                                                value={email}
                                                onChangeText={setEmail}
                                            />
                                        </View>
                                        <View style={styles.divider} />
                                        <View style={styles.inputWrapper}>
                                            <AntDesign name="lock" size={22} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Password *"
                                                placeholderTextColor="rgba(255,255,255,0.5)"
                                                secureTextEntry
                                                value={password}
                                                onChangeText={setPassword}
                                            />
                                        </View>
                                    </View>

                                    <View style={[styles.inputGroup, { marginTop: 12 }]}>
                                        <View style={styles.inputWrapper}>
                                            <AntDesign name="user" size={22} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Full Name *"
                                                placeholderTextColor="rgba(255,255,255,0.5)"
                                                value={fullName}
                                                onChangeText={setFullName}
                                            />
                                        </View>
                                        <View style={styles.divider} />
                                        <View style={styles.inputWrapper}>
                                            <AntDesign name="idcard" size={22} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Nickname"
                                                placeholderTextColor="rgba(255,255,255,0.5)"
                                                value={nickname}
                                                onChangeText={setNickname}
                                            />
                                        </View>
                                    </View>

                                    <View style={[styles.inputGroup, { marginTop: 12 }]}>
                                        <TouchableOpacity
                                            style={styles.inputWrapper}
                                            onPress={() => setShowDatePicker(true)}
                                            activeOpacity={0.7}
                                        >
                                            <AntDesign name="calendar" size={22} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
                                            <Text style={[styles.inputText, !dob && styles.placeholderText]}>
                                                {dob || 'Date of Birth'}
                                            </Text>
                                        </TouchableOpacity>

                                        <View style={styles.divider} />

                                        <View style={styles.inputWrapper}>
                                            <AntDesign name="phone" size={22} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Phone Number"
                                                placeholderTextColor="rgba(255,255,255,0.5)"
                                                keyboardType="phone-pad"
                                                value={phone}
                                                onChangeText={setPhone}
                                            />
                                        </View>
                                    </View>

                                    <View style={[styles.inputGroup, { marginTop: 12 }]}>
                                        <View style={styles.inputWrapper}>
                                            <AntDesign name="home" size={22} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Address"
                                                placeholderTextColor="rgba(255,255,255,0.5)"
                                                value={address}
                                                onChangeText={setAddress}
                                            />
                                        </View>
                                    </View>
                                </View>

                                <TouchableOpacity
                                    onPress={handleRegister}
                                    style={styles.registerButton}
                                    disabled={loading}
                                    activeOpacity={0.8}
                                >
                                    <Text style={styles.registerButtonText}>
                                        {loading ? "Creating Account..." : "Create Account"}
                                    </Text>
                                </TouchableOpacity>
                            </BlurView>
                        </View>
                    </ScrollView>

                    {/* Date Picker Modal */}
                    {showDatePicker && Platform.OS === 'android' && (
                        <DateTimePicker
                            value={dobDate}
                            mode="date"
                            display="default"
                            onChange={onDateChange}
                            maximumDate={new Date()}
                            minimumDate={new Date(1900, 0, 1)}
                        />
                    )}
                    {Platform.OS === 'ios' && (
                        <Modal
                            visible={showDatePicker}
                            transparent={true}
                            animationType="fade"
                            onRequestClose={() => setShowDatePicker(false)}
                        >
                            <View style={styles.modalOverlay}>
                                <BlurView intensity={20} style={StyleSheet.absoluteFill} tint="dark" />
                                <View style={styles.modalContent}>
                                    <View style={styles.modalHeader}>
                                        <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                                            <Text style={styles.modalCancelText}>Cancel</Text>
                                        </TouchableOpacity>
                                        <Text style={styles.modalTitle}>Select Date</Text>
                                        <TouchableOpacity onPress={confirmDate}>
                                            <Text style={styles.modalDoneText}>Done</Text>
                                        </TouchableOpacity>
                                    </View>
                                    <DateTimePicker
                                        value={dobDate}
                                        mode="date"
                                        display="spinner"
                                        onChange={onDateChange}
                                        maximumDate={new Date()}
                                        minimumDate={new Date(1900, 0, 1)}
                                        style={styles.iosPicker}
                                        textColor="black"
                                    />
                                </View>
                            </View>
                        </Modal>
                    )}
                </KeyboardAvoidingView>
            </ImageBackground>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    backgroundImage: {
        flex: 1,
        width: '100%',
        height: '100%',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.2)', // Reduced opacity for brighter background
    },
    container: {
        flex: 1,
    },
    header: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 60 : 40,
        left: spacing.lg,
        zIndex: 10,
    },
    signInButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        gap: 8,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    signInText: {
        color: 'white',
        fontWeight: '600',
        fontSize: 14,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingTop: 120, // Increased to avoid header overlap
        paddingBottom: 40,
        paddingHorizontal: spacing.lg,
    },
    mainContent: {
        width: '100%',
        maxWidth: 400,
        alignSelf: 'center',
    },
    titleContainer: {
        marginBottom: 20, // Reduced from 32
        alignItems: 'center',
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: 'white',
        fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.8)',
    },
    glassCard: {
        borderRadius: 24,
        padding: 24,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    avatarContainer: {
        alignItems: 'center',
        marginBottom: 20, // Reduced from 32
    },
    avatarPicker: {
        position: 'relative',
    },
    avatar: {
        width: 100,
        height: 100,
        borderRadius: 50,
        borderWidth: 3,
        borderColor: 'white',
    },
    avatarPlaceholder: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
        borderStyle: 'dashed',
    },
    avatarPlaceholderText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 12,
        marginTop: 4,
    },
    editBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#007AFF',
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'white',
    },
    formContainer: {
        marginBottom: 24, // Reduced from 32
    },
    inputGroup: {
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        overflow: 'hidden',
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        height: 56,
    },
    inputIcon: {
        marginRight: 12,
        width: 24,
        textAlign: 'center',
    },
    input: {
        flex: 1,
        color: 'white',
        fontSize: 16,
        height: '100%',
    },
    inputText: {
        flex: 1,
        color: 'white',
        fontSize: 16,
    },
    placeholderText: {
        color: 'rgba(255,255,255,0.5)',
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.1)',
        marginLeft: 52,
    },
    registerButton: {
        backgroundColor: '#fff',
        height: 56,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    registerButtonText: {
        color: '#000',
        fontSize: 18,
        fontWeight: 'bold',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: 'white',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingBottom: 40,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    modalCancelText: {
        fontSize: 16,
        color: '#666',
    },
    modalDoneText: {
        fontSize: 16,
        color: '#007AFF',
        fontWeight: '600',
    },
    iosPicker: {
        height: 200,
    },
});
