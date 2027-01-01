import type { FooMeasure } from '../../../types';
import { DEFAULT_SIGNATURE } from '../../Signature/constants';
import { MISSING_PART_ID } from '../../SongParts/constants';

import { makeMeasures } from './makeMeasures';

export const makeFallbackMeasures = (
	measures: FooMeasure[],
	repeatPreRoll: number,
): FooMeasure[] => {
	if (measures.length > repeatPreRoll) {
		return [];
	}

	const lastMeasure = measures[measures.length - 1] as FooMeasure;
	const startBeat = lastMeasure.startBeat + lastMeasure.beats;

	return makeMeasures(MISSING_PART_ID, DEFAULT_SIGNATURE, 0, startBeat);
};
