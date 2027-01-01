import { createRoot } from 'solid-js';

import { signatureService } from '../Signature';
import { songService } from '../Song';
import { tempoService } from '../Tempo';
import { timelineService } from '../Timeline';

import { createTransportService } from './createTransportService';

export { createTransportService } from './createTransportService';
export { createTransportSchedule } from './createTransportSchedule';
export { TRANSPORT_BEAT_OFFSET, TRANSPORT_MAX_TONE_TIME, TRANSPORT_START } from './constants';
export { shouldTrigger } from './private/shouldTrigger';
export type {
	TransportFunction,
	TransportSchedule,
	TransportService,
	TransportServiceDependencies,
} from './types';

export const transportService = createRoot(() =>
	createTransportService({
		timelineService,
		signatureService,
		tempoService,
	}),
);

transportService.setLoopOn(songService.loop().on);
