import type { FooMeasure, TimelineTrack } from '../../types';

import { findMeasure } from './findMeasure';

export function findFirstMeasure(timeline: TimelineTrack): FooMeasure {
	const measure = findMeasure(timeline, 0);

	return measure as FooMeasure;
}
