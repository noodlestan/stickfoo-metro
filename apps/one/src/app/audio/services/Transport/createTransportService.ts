import { getTransport } from 'tone';

import { type BeatCallback, type TransportService } from './types';

export function createTransportService(): TransportService {
	const transport = getTransport();

	function start(): void {
		transport.start();
	}

	function stop(): void {
		transport.stop();
	}

	function setBpm(bpm: number): void {
		if (transport.bpm) {
			transport.bpm.value = bpm;
		}
	}

	function scheduleBeat(callback: BeatCallback): number {
		return transport.scheduleRepeat(callback, '4n');
	}

	function unscheduleBeat(id: number): void {
		transport.clear(id);
	}

	return {
		start,
		stop,
		setBpm,
		scheduleBeat,
		unscheduleBeat,
	};
}
