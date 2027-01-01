import type { FooMeasure } from '../../types';
import type { TransportService } from '../Transport/types';

export type CurrentMeasureServiceDependencies = {
	transportService: Pick<TransportService, 'time' | 'loopCount' | 'soundingTimeline'>;
};

export type CurrentMeasureService = {
	currentMeasure: () => FooMeasure | undefined;
	currentMeasureIndex: () => number;
	isPreRoll: () => boolean;
	preRollCount: () => number;
	loopCount: () => number;
	isPostRoll: () => boolean;
};
