import { createRoot } from 'solid-js';

import { signatureService } from '../Signature';
import { songService } from '../Song';

import { createTimelineService } from './createTimelineService';

export { createTimelineService } from './createTimelineService';
export { TIMELINE_NUM_PRE_ROLL_MEASURES, TIMELINE_NUM_TRAILING_MEASURES } from './constants';
export type { TimelineService, TimelineServiceDependencies } from './types';

export const timelineService = createRoot(() =>
	createTimelineService({ songService, signatureService }),
);
