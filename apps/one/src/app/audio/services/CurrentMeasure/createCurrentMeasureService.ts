import { findMeasure } from '../../time/findMeasure';
import type { FooMeasure } from '../../types';

import type { CurrentMeasureService, CurrentMeasureServiceDependencies } from './types';

export function createCurrentMeasureService(
	dependencies: CurrentMeasureServiceDependencies,
): CurrentMeasureService {
	const { transportService } = dependencies;

	function currentMeasure(): FooMeasure | undefined {
		const timeline = transportService.soundingTimeline();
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
		return transportService.soundingTimeline().offset;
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
