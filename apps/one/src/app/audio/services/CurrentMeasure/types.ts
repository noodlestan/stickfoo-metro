import type { FooMeasure } from '../../types';
import type { TimelineService } from '../Timeline/types';
import type { TransportService } from '../Transport/types';

export type CurrentMeasureServiceDependencies = {
	timelineService: Pick<TimelineService, 'createTimelineTrack'>;
	transportService: Pick<TransportService, 'time' | 'loopCount'>;
};

export type CurrentMeasureService = {
	currentMeasure: () => FooMeasure | undefined;
	currentMeasureIndex: () => number;
	isPreRoll: () => boolean;
	preRollCount: () => number;
	loopCount: () => number;
	isPostRoll: () => boolean;
};
