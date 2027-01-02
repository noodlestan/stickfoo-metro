import { useContext } from 'solid-js';

import type { AudioServices } from '../../../types';

import { AudioServicesContextCTX } from './AudioServicesContextCTX';

export const useAudioServicesContext = (): AudioServices => {
	const services = useContext(AudioServicesContextCTX);

	if (services === undefined) {
		throw new Error('useAudioServices() must be wrapped in <AudioServicesProvider/>');
	}

	return services;
};
