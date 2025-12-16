import { Fonts } from '@/constants/theme';
import { Text } from '@react-navigation/elements';
import { ImageBackground } from 'expo-image';
import { useRouter } from 'expo-router';
import { Dimensions, Image, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const { height } = Dimensions.get('window');
const { width } = Dimensions.get('window');
const bgImage = require('@/assets/images/bg.jpg');
export default function HomeScreen() {
  const router = useRouter();
  return (
  <SafeAreaProvider>
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
      <ImageBackground source={bgImage} contentFit="cover" style={styles.image}>
        <View style={styles.intro}>
          <Image
            source={require('@/assets/images/hatfood.png')}
            style={{
              width: width,
              height: width * 0.5,
              resizeMode: 'contain',
              backgroundColor: 'transparent',
              alignSelf: 'center',
            }}
          />
          <Text style={styles.text}>CookMate</Text>
          <Text style={styles.text1}>Let&apos;s join our community to cook better food!</Text>
        </View>
        <View>
          <Pressable style={styles.button} onPress={() => router.push('/login')}>
            <Text style={styles.buttonText}>Get Started</Text>
          </Pressable>
        </View>
      </ImageBackground>
    </SafeAreaView>
  </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  image: {
    flex: 1,
  },
  intro: {
    marginHorizontal: width * 0.15,
    marginTop: height * 0.10,
    padding: 10,
  },
  text: {
    color: 'black',
    fontSize: width * 0.07,
    lineHeight: width * 0.15,
    fontWeight: 'bold',
    fontFamily: Fonts.serif,
    textAlign: 'center'
  },
  text1:{
    color: '#333',
    fontSize: width * 0.035,
    fontFamily: Fonts.serif,
    textAlign: 'center'
  },
  button: {
    alignSelf: 'center',
    marginTop: height * 0.05,
    backgroundColor: '#555151ff',
    paddingVertical: height * 0.02,
    paddingHorizontal: width * 0.1,
    borderRadius: 50,
  },
  buttonText: {
    color: 'white',
    fontFamily: Fonts.serif,
    fontSize: width * 0.04,
    textAlign: 'center',
    fontWeight: 'bold',
  },
});
