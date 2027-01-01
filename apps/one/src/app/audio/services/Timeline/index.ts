import { createRoot } from 'solid-js';

import { signatureService } from '../Signature';
import { songService } from '../Song';

import { createTimelineService } from './createTimelineService';

export { createTimelineService } from './createTimelineService';
export { TIMELINE_NUM_PRE_ROLL_MEASURES, TIMELINE_NUM_TRAILING_MEASURES } from './constants';
export { findFirstMeasure } from './findFirstMeasure';
export { findMeasure } from './findMeasure';
export { findMeasureByToneBeat } from './findMeasureByToneBeat';
export { getLoopWindow } from './private/getLoopWindow';
export type { LoopWindow } from './private/getLoopWindow';
export { TimelineError } from './TimeLineError';
export type { TimelineService, TimelineServiceDependencies } from './types';

export const timelineService = createRoot(() =>
	createTimelineService({ songService, signatureService }),
);
