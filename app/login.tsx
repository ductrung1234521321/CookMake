import { spacing } from "@/constants/responsive";
import { useAuthContext } from "@/context/AuthContext";
import { useAuth } from "@/hooks/useAuth";
import AntDesign from '@expo/vector-icons/AntDesign';
import Fontisto from '@expo/vector-icons/Fontisto';
import { BlurView } from 'expo-blur';
import { ImageBackground } from 'expo-image';
import { Link, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from "react";
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

const bgImage = require('@/assets/images/bglogin.jpg');

export default function LoginScreen() {
    const router = useRouter();
    const { loading, loginUser } = useAuth();
    const { signInWithGoogle, isGoogleLoading, isGoogleAvailable } = useAuthContext();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const handleLogin = async () => {
        if (!email || !password) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Please enter both email and password.'
            });
            return;
        }
        try {
            await loginUser(email, password);

            // Navigate immediately - don't wait for toast
            router.replace('/(tabs)/home');

            // Show success toast after navigation
            Toast.show({
                type: 'success',
                text1: 'Welcome Back!',
                text2: 'Login successful.',
            });
        } catch (error: any) {
            console.error('Login error:', error);
            const errorMessage = error.message || "An unexpected error occurred.";
            Toast.show({
                type: 'error',
                text1: 'Login Failed',
                text2: errorMessage
            });
        }
    }

    const handleGoogleSignIn = async () => {
        try {
            await signInWithGoogle();

            // Navigate immediately
            router.replace('/(tabs)/home');

            Toast.show({
                type: 'success',
                text1: 'Welcome!',
                text2: 'Đăng nhập Google thành công.',
            });
        } catch (error: any) {
            console.error('Google Sign-In error:', error);
            const errorMessage = error.message || "Google Sign-In failed.";

            // Don't show error for cancelled sign-in
            if (!errorMessage.includes('hủy') && !errorMessage.includes('cancelled')) {
                Toast.show({
                    type: 'error',
                    text1: 'Google Sign-In Failed',
                    text2: errorMessage
                });
            }
        }
    }

    return (
        <SafeAreaProvider>
            <StatusBar style="light" />
            <ImageBackground source={bgImage} contentFit="cover" style={styles.backgroundImage}>
                <View style={styles.overlay} />
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    style={styles.container}
                >
                    <View style={styles.contentContainer}>
                        <View style={styles.header}>
                            <Link href="/register" asChild>
                                <TouchableOpacity style={styles.signUpButton}>
                                    <Text style={styles.signUpText}>Sign Up</Text>
                                    <AntDesign name="arrow-right" size={16} color="white" />
                                </TouchableOpacity>
                            </Link>
                        </View>

                        <View style={styles.mainContent}>
                            <View style={styles.logoContainer}>
                                <Image
                                    source={require('@/assets/images/hatfood.png')}
                                    style={styles.logo}
                                />
                                <Text style={styles.appName}>CookMate</Text>
                                <Text style={styles.tagline}>Welcome back, Chef!</Text>
                            </View>

                            <BlurView intensity={80} tint="dark" style={styles.glassCard}>
                                <View style={styles.inputContainer}>
                                    <View style={styles.inputWrapper}>
                                        <Fontisto name="email" size={20} color="rgba(255,255,255,0.7)" style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Email Address"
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
                                            placeholder="Password"
                                            placeholderTextColor="rgba(255,255,255,0.5)"
                                            secureTextEntry
                                            value={password}
                                            onChangeText={setPassword}
                                        />
                                    </View>
                                </View>

                                <TouchableOpacity style={styles.forgotButton}>
                                    <Text style={styles.forgotText}>Forgot Password?</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={handleLogin}
                                    style={styles.loginButton}
                                    disabled={loading}
                                    activeOpacity={0.8}
                                >
                                    <Text style={styles.loginButtonText}>
                                        {loading ? "Signing In..." : "Sign In"}
                                    </Text>
                                </TouchableOpacity>
                            </BlurView>

                            <View style={styles.socialSection}>
                                <View style={styles.dividerContainer}>
                                    <View style={styles.line} />
                                    <Text style={styles.orText}>Or continue with</Text>
                                    <View style={styles.line} />
                                </View>

                                <TouchableOpacity
                                    style={[styles.googleButton, (!isGoogleAvailable || isGoogleLoading) && styles.googleButtonDisabled]}
                                    activeOpacity={0.8}
                                    onPress={handleGoogleSignIn}
                                    disabled={!isGoogleAvailable || isGoogleLoading}
                                >
                                    {isGoogleLoading ? (
                                        <ActivityIndicator size="small" color="#DB4437" />
                                    ) : (
                                        <AntDesign name="google" size={24} color={isGoogleAvailable ? "#DB4437" : "#999"} />
                                    )}
                                    <Text style={[styles.googleButtonText, !isGoogleAvailable && { color: '#999' }]}>
                                        {!isGoogleAvailable ? "Chỉ hỗ trợ Dev Build" : isGoogleLoading ? "Đang đăng nhập..." : "Google"}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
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
    contentContainer: {
        flex: 1,
        paddingHorizontal: spacing.lg,
        justifyContent: 'center',
    },
    header: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? 60 : 40,
        right: spacing.lg,
        zIndex: 10,
    },
    signUpButton: {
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
    signUpText: {
        color: 'white',
        fontWeight: '600',
        fontSize: 14,
    },
    mainContent: {
        width: '100%',
        maxWidth: 400,
        alignSelf: 'center',
    },
    logoContainer: {
        alignItems: 'center',
        marginBottom: 40,
    },
    logo: {
        width: 100,
        height: 100,
        resizeMode: 'contain',
        marginBottom: 16,
        shadowColor: '#fff',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 15,
        elevation: 10, // Android
    },
    appName: {
        fontSize: 36,
        fontWeight: 'bold',
        color: 'white',
        fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
        letterSpacing: 1,
    },
    tagline: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.8)',
        marginTop: 8,
    },
    glassCard: {
        borderRadius: 24,
        padding: 24,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    inputContainer: {
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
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
    divider: {
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    forgotButton: {
        alignSelf: 'flex-end',
        marginTop: 16,
        marginBottom: 24,
    },
    forgotText: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 14,
    },
    loginButton: {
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
    loginButtonText: {
        color: '#000',
        fontSize: 18,
        fontWeight: 'bold',
    },
    socialSection: {
        marginTop: 40,
    },
    dividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    line: {
        flex: 1,
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    orText: {
        color: 'rgba(255,255,255,0.6)',
        marginHorizontal: 16,
        fontSize: 14,
    },
    googleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'white',
        height: 56,
        borderRadius: 16,
        gap: 12,
    },
    googleButtonDisabled: {
        opacity: 0.7,
    },
    googleButtonText: {
        color: '#000',
        fontSize: 16,
        fontWeight: '600',
    },
});