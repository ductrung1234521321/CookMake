import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants"; // Cần để lấy Project ID
import * as Device from "expo-device"; // Cần import cái này để check máy thật/ảo
import * as Notifications from "expo-notifications";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

const STORAGE_KEY = "@expo_push_token";

export function useExpoPushToken() {
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);

  useEffect(() => {
    let subscription: Notifications.Subscription | null = null;

    const register = async () => {
      try {
        // 1. Kiểm tra xem có phải máy thật không. Máy ảo không hỗ trợ Push Notification.
        if (!Device.isDevice) {
          console.log("⚠️ Push Notifications chỉ hoạt động trên thiết bị vật lý (Physical Device).");
          return;
        }

        // 2. Cấu hình Channel cho Android
        if (Platform.OS === "android") {
          await Notifications.setNotificationChannelAsync("default", {
            name: "default",
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: "#FF231F7C",
          });
        }

        // 3. Kiểm tra cache (để load nhanh UI nếu đã từng xin quyền)
        const cached = await AsyncStorage.getItem(STORAGE_KEY);
        if (cached) setExpoPushToken(cached);

        // 4. Xin quyền
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== "granted") {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }

        if (finalStatus !== "granted") {
          console.log("❌ Quyền thông báo bị từ chối!");
          return;
        }

        // 5. Lấy Token (FIX QUAN TRỌNG: Thêm projectId)
        // Lấy Project ID từ cấu hình app.json/app.config.js để chạy đúng với EAS Build
        const projectId =
          Constants?.expoConfig?.extra?.eas?.projectId ?? 
          Constants?.easConfig?.projectId;

        if (!projectId) {
             console.log("⚠️ Không tìm thấy Project ID. Hãy kiểm tra app.json (extra.eas.projectId)");
             // Vẫn thử lấy token kể cả khi thiếu ID (có thể chạy được ở Expo Go nhưng fail ở Prod)
        }

        const tokenData = await Notifications.getExpoPushTokenAsync({
          projectId: projectId, 
        });
        
        const newToken = tokenData.data;
        console.log("🔥 Expo Push Token:", newToken);

        setExpoPushToken(newToken);
        await AsyncStorage.setItem(STORAGE_KEY, newToken);

        // 6. Lắng nghe nếu token thay đổi
        subscription = Notifications.addPushTokenListener((tokenInfo: any) => {
            console.log("🔄 Token thay đổi:", tokenInfo.data);
            setExpoPushToken(tokenInfo.data);
            AsyncStorage.setItem(STORAGE_KEY, tokenInfo.data);
        });

      } catch (err) {
        console.error("❌ Lỗi đăng ký Push Notification:", err);
      }
    };

    register();

    return () => {
      subscription && subscription.remove();
    };
  }, []);

  return expoPushToken;
}