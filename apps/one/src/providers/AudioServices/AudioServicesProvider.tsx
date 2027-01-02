import { type ParentComponent } from 'solid-js';

import { AudioServicesContextCTX, createAudioServices } from './private';

export const AudioServicesProvider: ParentComponent = props => {
	const services = createAudioServices();

	return (
		<AudioServicesContextCTX.Provider value={services}>
			{props.children}
		</AudioServicesContextCTX.Provider>
	);
};
