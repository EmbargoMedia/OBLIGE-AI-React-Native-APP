import { Linking } from 'react-native';
import { hearingWhoUrl } from '@/features/hearing/constants/hearingExperience';
export async function openHearingWhoReference(): Promise<void> { await Linking.openURL(hearingWhoUrl); }
