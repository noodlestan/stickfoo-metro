import { createMemo } from 'solid-js';

import type { TimelineTrack } from '../../types';

import { makeArrangementMeasures } from './private/makeArrangementMeasures';
import { makeFallbackMeasures } from './private/makeFallbackMeasures';
import { makePostRollMeasures } from './private/makePostRollMeasures';
import { makePreRollMeasures } from './private/makePreRollMeasures';
import type { TimelineService, TimelineServiceDependencies } from './types';

export function createTimelineService(dependencies: TimelineServiceDependencies): TimelineService {
	const { songService, signatureService } = dependencies;

	const createTimelineTrack = createMemo((): TimelineTrack => {
		const { signatureEvents } = signatureService.createSignatureTrack();
		const { arrangementEvents } = songService.createArrangementTrack();

		const preRollMeasures = makePreRollMeasures(signatureEvents);
		const repeatPreRoll = preRollMeasures.length;
		const measures = makeArrangementMeasures(arrangementEvents, preRollMeasures);
		const fallbackMeasures = makeFallbackMeasures(measures, repeatPreRoll);
		const postRollMeasures = makePostRollMeasures(measures);

		measures.push(...fallbackMeasures, ...postRollMeasures);

		return { measures, offset: repeatPreRoll };
	});

	return {
		createTimelineTrack,
	};
}
