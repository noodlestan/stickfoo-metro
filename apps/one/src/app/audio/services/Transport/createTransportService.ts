import { Transport } from 'tone';

import { type BeatCallback, type TransportService } from './types';

export function createTransportService(): TransportService {
	function start(): void {
		Transport.start();
	}

	function stop(): void {
		Transport.stop();
	}

	function scheduleBeat(callback: BeatCallback): number {
		return Transport.scheduleRepeat(callback, '4n');
	}

	function unscheduleBeat(id: number): void {
		Transport.clear(id);
	}

	return {
		start,
		stop,
		scheduleBeat,
		unscheduleBeat,
	};
}
