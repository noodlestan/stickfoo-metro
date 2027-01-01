import type { Arrangement, ArrangementTrackEvent, SongPart } from '../../../types';
import { DEFAULT_SIGNATURE } from '../../Signature/constants';
import { getBeatsFromSignature } from '../../Signature/getBeatsFromSignature';

export const makeArrangementTrackEvent = (
	index: number,
	getPart: (id: string) => SongPart,
	arrangement: Arrangement,
	previousEvent?: ArrangementTrackEvent,
): ArrangementTrackEvent => {
	const { part: partId, repeat } = arrangement;
	const part = getPart(partId);

	const measure = previousEvent ? previousEvent.measure + previousEvent.measures : 0;
	const signature = part.signature || previousEvent?.signature || DEFAULT_SIGNATURE;
	const measures = repeat * (part.measures || 1);
	const beats = measures * getBeatsFromSignature(signature);

	return {
		index,
		measure,
		arrangement,
		part,
		measures,
		beats,
		signature,
	};
};
