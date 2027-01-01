import { createEffect, onCleanup } from 'solid-js';

import type { FooInterval } from '../../types';

import type { TransportFunction, TransportService } from './types';

export function createTransportSchedule(
	transportService: TransportService,
	fn: TransportFunction,
	interval: FooInterval,
	shouldSchedule?: () => boolean,
): void {
	createEffect(() => {
		if (transportService.isPlaying() && (!shouldSchedule || shouldSchedule())) {
			const tickId = transportService.schedule(fn, interval);
			onCleanup(() => {
				transportService.unschedule(tickId);
			});
		}
	});
}
