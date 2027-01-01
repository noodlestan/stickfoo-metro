import type { FooMeasure } from '../../../types';

import { makeMeasures } from './makeMeasures';

export const makePostRollMeasures = (measures: FooMeasure[]): FooMeasure[] => {
	const lastMeasure = measures[measures.length - 1] as FooMeasure;
	const atMeasure = lastMeasure.index + 1;
	const atBeat = lastMeasure.startBeat + lastMeasure.beats;
	const postRollMeasures = makeMeasures('', lastMeasure.signature, atMeasure, atBeat, 1, 1, true);

	return postRollMeasures;
};
