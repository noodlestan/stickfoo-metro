import { timelineService } from '../Timeline';
import { transportService } from '../Transport';

import { createCurrentMeasureService } from './createCurrentMeasureService';

export { createCurrentMeasureService } from './createCurrentMeasureService';
export type { CurrentMeasureService, CurrentMeasureServiceDependencies } from './types';

export const currentMeasureService = createCurrentMeasureService({
	timelineService,
	transportService,
});
