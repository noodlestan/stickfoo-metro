import type { ArrangementTrackEvent, FooMeasure } from '../../../types';
import { DEFAULT_SIGNATURE } from '../../Signature/constants';
import { TRANSPORT_BEAT_OFFSET } from '../../Transport/constants';

import { makeMeasures } from './makeMeasures';

export const makeArrangementMeasures = (
	arrangementEvents: ArrangementTrackEvent[],
	preRollMeasures: FooMeasure[],
): FooMeasure[] => {
	return arrangementEvents.reduce((acc: FooMeasure[], event: ArrangementTrackEvent) => {
		const { measure, arrangement, part } = event;
		const { signature, measures } = part;
		const { repeat } = arrangement;

		const previousMeasure = acc[acc.length - 1];
		const startBeat = previousMeasure
			? previousMeasure.startBeat + previousMeasure.beats
			: TRANSPORT_BEAT_OFFSET;

		const currentSignature =
			signature || (previousMeasure ? previousMeasure.signature : DEFAULT_SIGNATURE);

		const partMeasures = makeMeasures(
			part.id,
			currentSignature,
			measure,
			startBeat,
			measures || 1,
			repeat,
		);

		return [...acc, ...partMeasures];
	}, preRollMeasures);
};
