import Header from '@/components/Header';
import { MEDIA_URL } from '@/constants/api';
import { borderRadius, fs, spacing } from '@/constants/responsive';
import { Fonts } from '@/constants/theme';
import { useAuthContext } from '@/context/AuthContext';
import { uploadImage } from '@/services/upload';
import { getUserProfile, updateUserAvatar, updateUserProfile } from '@/services/user';
import { fixImageUrl } from '@/utils/format';
import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { BlurView } from 'expo-blur';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

export default function EditProfileScreen() {
    const router = useRouter();
    const { user: authUser, refreshUser } = useAuthContext();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Form State
    const [fullName, setFullName] = useState('');
    const [nickName, setNickName] = useState('');
    const [dob, setDob] = useState<Date | null>(null);
    const [address, setAddress] = useState('');
    const [phone, setPhone] = useState('');
    const [avatarUri, setAvatarUri] = useState<string | null>(null);
    const [currentAvatarUrl, setCurrentAvatarUrl] = useState<string | null>(null);

    // Date Picker State
    const [showDatePicker, setShowDatePicker] = useState(false);

    useEffect(() => {
        loadUserProfile();
    }, []);

    const loadUserProfile = async () => {
        if (!authUser?.id) return;

        try {
            setLoading(true);
            const data = await getUserProfile(authUser.id);

            setFullName(data.fullName || '');
            setNickName(data.nickName || '');
            setAddress(data.address || '');
            setPhone(data.phone || '');
            if (data.dob) {
                setDob(new Date(data.dob));
            }

            // Set current avatar
            const url = data.avatar?.url
                ? fixImageUrl(data.avatar.url)
                : data.avatarUrl
                    ? (data.avatarUrl.startsWith('http') ? data.avatarUrl : `${MEDIA_URL}/${data.avatarUrl}`)
                    : null;
            setCurrentAvatarUrl(url);

        } catch (error) {
            console.error('Failed to load profile:', error);
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to load profile data'
            });
        } finally {
            setLoading(false);
        }
    };

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'] as any,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled) {
            setAvatarUri(result.assets[0].uri);
        }
    };

    const handleSave = async () => {
        if (!fullName.trim()) {
            Toast.show({
                type: 'error',
                text1: 'Validation Error',
                text2: 'Full Name is required'
            });
            return;
        }

        try {
            setSaving(true);

            // 1. Upload avatar if changed
            if (avatarUri) {
                const mediaRes = await uploadImage(avatarUri);
                if (mediaRes && mediaRes.id) {
                    await updateUserAvatar(mediaRes.id);
                }
            }

            // 2. Update profile info
            const updateData = {
                fullName,
                nickName,
                address,
                phone,
                dob: dob ? dob.toISOString() : null
            };

            await updateUserProfile(updateData);
            await refreshUser(); // Refresh local auth context

            Toast.show({
                type: 'success',
                text1: 'Success',
                text2: 'Profile updated successfully'
            });

            // Go back after short delay
            setTimeout(() => {
                router.back();
            }, 1000);

        } catch (error: any) {
            console.error('Update failed:', error);
            Toast.show({
                type: 'error',
                text1: 'Update Failed',
                text2: error.message || 'Something went wrong'
            });
        } finally {
            setSaving(false);
        }
    };

    const onDateChange = (event: any, selectedDate?: Date) => {
        if (Platform.OS === 'android') {
            setShowDatePicker(false);
        }

        if (selectedDate) {
            setDob(selectedDate);
        }
    };

    const formatDate = (date: Date | null) => {
        if (!date) return '';
        return date.toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
                <Header showBack onBack={() => router.back()} title="Edit Profile" />
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#000" />
                </View>
            </SafeAreaView>
        );
    }

    const displayAvatar = avatarUri || currentAvatarUrl || 'https://via.placeholder.com/150/E5E5EA/666?text=User';

    return (
        <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
            <Header
                showBack
                onBack={() => router.back()}
                title="Edit Profile"
                rightComponent={<View />}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Avatar Picker */}
                    <View style={styles.avatarContainer}>
                        <TouchableOpacity onPress={pickImage} style={styles.avatarWrapper}>
                            <Image source={{ uri: displayAvatar }} style={styles.avatar} />
                            <View style={styles.editBadge}>
                                <Feather name="camera" size={16} color="#FFF" />
                            </View>
                        </TouchableOpacity>
                        <Text style={styles.changePhotoText}>Change Profile Photo</Text>
                    </View>

                    <View style={styles.formSection}>
                        {/* Full Name */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Full Name <Text style={styles.required}>*</Text></Text>
                            <View style={styles.inputWrapper}>
                                <Feather name="user" size={20} color="#666" style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    value={fullName}
                                    onChangeText={setFullName}
                                    placeholder="Enter your full name"
                                    placeholderTextColor="#999"
                                />
                            </View>
                        </View>

                        {/* Nickname */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Nickname</Text>
                            <View style={styles.inputWrapper}>
                                <Feather name="at-sign" size={20} color="#666" style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    value={nickName}
                                    onChangeText={setNickName}
                                    placeholder="Enter your nickname"
                                    placeholderTextColor="#999"
                                />
                            </View>
                        </View>

                        {/* Date of Birth */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Date of Birth</Text>
                            <TouchableOpacity
                                style={styles.inputWrapper}
                                onPress={() => setShowDatePicker(true)}
                            >
                                <Feather name="calendar" size={20} color="#666" style={styles.inputIcon} />
                                <Text style={[styles.inputText, !dob && styles.placeholderText]}>
                                    {dob ? formatDate(dob) : 'Select date of birth'}
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {/* Phone */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Phone Number</Text>
                            <View style={styles.inputWrapper}>
                                <Feather name="phone" size={20} color="#666" style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    value={phone}
                                    onChangeText={setPhone}
                                    placeholder="Enter phone number"
                                    placeholderTextColor="#999"
                                    keyboardType="phone-pad"
                                />
                            </View>
                        </View>

                        {/* Address */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Address</Text>
                            <View style={styles.inputWrapper}>
                                <Feather name="map-pin" size={20} color="#666" style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    value={address}
                                    onChangeText={setAddress}
                                    placeholder="Enter your address"
                                    placeholderTextColor="#999"
                                />
                            </View>
                        </View>
                    </View>

                    <TouchableOpacity
                        style={[styles.saveButton, saving && styles.saveButtonDisabled]}
                        onPress={handleSave}
                        disabled={saving}
                    >
                        {saving ? (
                            <ActivityIndicator color="#FFF" />
                        ) : (
                            <Text style={styles.saveButtonText}>Save Changes</Text>
                        )}
                    </TouchableOpacity>

                </ScrollView>
            </KeyboardAvoidingView>

            {/* Date Picker Modal for iOS */}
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
                                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                                    <Text style={styles.modalDoneText}>Done</Text>
                                </TouchableOpacity>
                            </View>
                            <DateTimePicker
                                value={dob || new Date()}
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

            {/* Android Date Picker */}
            {showDatePicker && Platform.OS === 'android' && (
                <DateTimePicker
                    value={dob || new Date()}
                    mode="date"
                    display="default"
                    onChange={onDateChange}
                    maximumDate={new Date()}
                    minimumDate={new Date(1900, 0, 1)}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        padding: spacing.lg,
    },
    avatarContainer: {
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    avatarWrapper: {
        position: 'relative',
        marginBottom: spacing.sm,
    },
    avatar: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#F5F5F5',
    },
    editBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#007AFF',
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#FFF',
    },
    changePhotoText: {
        fontSize: fs(14),
        color: '#007AFF',
        fontWeight: '600',
        fontFamily: Fonts.serif,
    },
    formSection: {
        marginBottom: spacing.xl,
    },
    inputGroup: {
        marginBottom: spacing.lg,
    },
    label: {
        fontSize: fs(14),
        fontWeight: '600',
        color: '#333',
        marginBottom: spacing.xs,
        fontFamily: Fonts.serif,
    },
    required: {
        color: '#FF6B6B',
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E5E5E5',
        borderRadius: borderRadius.md,
        paddingHorizontal: spacing.md,
        height: 50,
        backgroundColor: '#FAFAFA',
    },
    inputIcon: {
        marginRight: spacing.sm,
    },
    input: {
        flex: 1,
        fontSize: fs(15),
        color: '#333',
        height: '100%',
        fontFamily: Fonts.serif,
    },
    inputText: {
        flex: 1,
        fontSize: fs(15),
        color: '#333',
        fontFamily: Fonts.serif,
    },
    placeholderText: {
        color: '#999',
    },
    saveButton: {
        backgroundColor: '#000',
        height: 56,
        borderRadius: borderRadius.lg,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
    },
    saveButtonDisabled: {
        opacity: 0.7,
    },
    saveButtonText: {
        color: '#FFF',
        fontSize: fs(16),
        fontWeight: '700',
        fontFamily: Fonts.serif,
    },

    // Modal Styles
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
