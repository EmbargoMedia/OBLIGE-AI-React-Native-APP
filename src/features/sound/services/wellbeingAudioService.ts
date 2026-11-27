import { Audio, type AVPlaybackStatus } from 'expo-av';

export type WellbeingAudio = Audio.Sound;
export async function createWellbeingAudio(uri: string, volume: number, repeat: boolean, onStatus: (status: AVPlaybackStatus) => void): Promise<WellbeingAudio> {
  await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: false, shouldDuckAndroid: true, playThroughEarpieceAndroid: false });
  const sound = new Audio.Sound();
  sound.setOnPlaybackStatusUpdate(onStatus);
  try {
    await sound.loadAsync({ uri }, { shouldPlay: false, volume, isLooping: repeat, progressUpdateIntervalMillis: 250 }, false);
    return sound;
  } catch (reason) {
    sound.setOnPlaybackStatusUpdate(null);
    await sound.unloadAsync().catch(() => undefined);
    throw reason;
  }
}
export async function releaseWellbeingAudio(sound: WellbeingAudio | null): Promise<void> {
  if (!sound) return;
  sound.setOnPlaybackStatusUpdate(null);
  try { await sound.unloadAsync(); } catch { await sound.stopAsync().catch(() => undefined); }
}
