import type { FooTime } from '../../types';

export class TimelineError extends Error {
	time: FooTime;

	constructor(time: FooTime) {
		super(`Invalid time: ${time.measure}:${time.beat}:${time.frame}`);
		this.name = 'TimelineError';
		this.time = time;
	}
}
