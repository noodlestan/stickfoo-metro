import type { FooTime } from '../../../types';
import type { TransportSchedule } from '../types';

export const shouldTrigger = (schedule: TransportSchedule, time: FooTime): boolean => {
	const { next: when } = schedule;

	return (
		time.measure > when.measure ||
		(time.measure === when.measure && time.beat > when.beat) ||
		(time.measure === when.measure && time.beat === when.beat && time.frame >= when.frame)
	);
};
