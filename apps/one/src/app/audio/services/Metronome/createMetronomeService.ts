import { createSignal } from 'solid-js';

import type { MetronomeService, MetronomeServiceDependencies } from './types';

export function createMetronomeService(
	dependencies: MetronomeServiceDependencies,
): MetronomeService {
	const { toneService, tempoService, signatureService, samplerService, transportService } =
		dependencies;
	const [isPlaying, setIsPlaying] = createSignal(false);
	const [currentBeat, setCurrentBeat] = createSignal(1);
	let scheduledBeatId: number | undefined;
	let nextBeat = 1;
	let playbackGeneration = 0;

	function handleBeat(scheduledTime: number): void {
		// Apply live tempo changes from the next beat.
		const bpm = tempoService?.bpm();
		if (bpm !== undefined) {
			transportService.setBpm?.(bpm);
		}

		const beat = nextBeat;
		samplerService.playSample(beat, scheduledTime);
		setCurrentBeat(beat);

		const numberOfBeats = signatureService.num();
		nextBeat = beat >= numberOfBeats ? 1 : beat + 1;
	}

	async function start(): Promise<void> {
		if (isPlaying()) {
			return;
		}

		const generation = playbackGeneration;
		await toneService.start();
		if (generation !== playbackGeneration || isPlaying()) {
			return;
		}

		const bpm = tempoService?.bpm();
		if (bpm !== undefined) {
			transportService.setBpm?.(bpm);
		}
		scheduledBeatId = transportService.scheduleBeat(handleBeat);
		setIsPlaying(true);
		transportService.start();
	}

	function stop(): void {
		playbackGeneration += 1;

		if (scheduledBeatId !== undefined) {
			transportService.unscheduleBeat(scheduledBeatId);
			scheduledBeatId = undefined;
		}

		transportService.stop();
		nextBeat = 1;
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
