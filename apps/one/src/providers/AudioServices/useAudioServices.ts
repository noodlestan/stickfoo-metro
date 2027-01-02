import { useAudioServicesContext } from './private';
import type { AudioServices } from './types';

export const useAudioServices = (): AudioServices => useAudioServicesContext();
