import type { FooMeasure } from '../../types';
import { findMeasure } from '../Timeline';

import type { CurrentMeasureService, CurrentMeasureServiceDependencies } from './types';

export function createCurrentMeasureService(
	dependencies: CurrentMeasureServiceDependencies,
): CurrentMeasureService {
	const { timelineService, transportService } = dependencies;

	function currentMeasure(): FooMeasure | undefined {
		const timeline = timelineService.createTimelineTrack();
		const index = transportService.time().measure;

		return findMeasure(timeline, index);
	}

	function currentMeasureIndex(): number {
		const measure = currentMeasure();

		return measure ? measure.index : -1;
	}

	function isPreRoll(): boolean {
		return transportService.time().measure < 0;
	}

	function preRollCount(): number {
		return timelineService.createTimelineTrack().offset;
	}

	function loopCount(): number {
		return transportService.loopCount();
	}

	function isPostRoll(): boolean {
		return currentMeasure()?.end === true;
	}

	return {
		currentMeasure,
		currentMeasureIndex,
		isPreRoll,
		preRollCount,
		loopCount,
		isPostRoll,
	};
}
