import { createSignal } from 'solid-js';

import type { MetronomeService, MetronomeServiceDependencies } from './types';

export function createMetronomeService(
	dependencies: MetronomeServiceDependencies,
): MetronomeService {
	const { toneService, samplerService, transportService } = dependencies;
	const [isPlaying, setIsPlaying] = createSignal(false);
	const [currentBeat, setCurrentBeat] = createSignal(1);
	let scheduledId: number | undefined;
	let playbackGeneration = 0;

	async function start(): Promise<void> {
		if (isPlaying()) {
			return;
		}

		const generation = playbackGeneration;
		await toneService.start();

		if (generation !== playbackGeneration || isPlaying()) {
			return;
		}

		transportService.start();
		scheduledId = transportService.schedule((currentTime, time) => {
			samplerService.playSample(time.beat + 1, currentTime);
			setCurrentBeat(time.beat + 1);
		}, 'beat');
		setIsPlaying(true);
	}

	function stop(): void {
		playbackGeneration += 1;

		if (scheduledId !== undefined) {
			transportService.unschedule(scheduledId);
			scheduledId = undefined;
		}

		transportService.stop();
		setCurrentBeat(1);
		setIsPlaying(false);
	}

	return {
		isPlaying,
		currentBeat,
		start,
		stop,
	};
}
