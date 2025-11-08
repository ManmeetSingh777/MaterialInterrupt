/**
 * Cartesia Voice Configuration
 * Reads voice IDs and names from environment variables
 */

export interface VoiceConfig {
  id: string;
  name: string;
  gender: 'female' | 'male';
  description: string;
}

export type VoiceId = 'female1' | 'female2' | 'male1' | 'male2';

export const CARTESIA_VOICES: Record<VoiceId, VoiceConfig> = {
  female1: {
    id: process.env.CARTESIA_VOICE_FEMALE_1_ID || '6ccbfb76-1fc6-48f7-b71d-91ac629824 7b',
    name: process.env.CARTESIA_VOICE_FEMALE_1_NAME || 'Tessa',
    gender: 'female',
    description: 'Professional, Clear',
  },
  female2: {
    id: process.env.CARTESIA_VOICE_FEMALE_2_ID || 'e07c00bc-4134-4eae-9ea4-1a55fb45746b',
    name: process.env.CARTESIA_VOICE_FEMALE_2_NAME || 'Brookie',
    gender: 'female',
    description: 'Warm, Friendly',
  },
  male1: {
    id: process.env.CARTESIA_VOICE_MALE_1_ID || '79f8b5fb-2cc8-479a-80df-29f7a7cf1a3e',
    name: process.env.CARTESIA_VOICE_MALE_1_NAME || 'Theo',
    gender: 'male',
    description: 'Natural, Conversational',
  },
  male2: {
    id: process.env.CARTESIA_VOICE_MALE_2_ID || '565510e8-6b45-45de-8758-13588fbaec73',
    name: process.env.CARTESIA_VOICE_MALE_2_NAME || 'Ray',
    gender: 'male',
    description: 'Deep, Authoritative',
  },
};

export const DEFAULT_VOICE: VoiceId = (process.env.CARTESIA_DEFAULT_VOICE as VoiceId) || 'female2'; // Brookie (warm, friendly)

export function getVoiceConfig(voiceId: VoiceId = DEFAULT_VOICE): VoiceConfig {
  return CARTESIA_VOICES[voiceId];
}

export function getAllVoices(): Array<VoiceConfig & { id: VoiceId }> {
  return Object.entries(CARTESIA_VOICES).map(([id, config]) => ({
    id: id as VoiceId,
    ...config,
  }));
}

