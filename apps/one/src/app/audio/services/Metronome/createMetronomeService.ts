import { createSignal } from 'solid-js';

import type { FooTime } from '../../types';
import { createTransportSchedule } from '../Transport';

import { getMetronomeNotes } from './private/getMetronomeNotes';
import type { MetronomeService, MetronomeServiceDependencies } from './types';

export function createMetronomeService(
	dependencies: MetronomeServiceDependencies,
): MetronomeService {
	const { toneService, tempoService, signatureService, samplerService, transportService } =
		dependencies;

	const { isReady, sampler } = samplerService.createSampler({
		map: {
			C1: '/audio/metronome/click.wav',
			C2: '/audio/metronome/wood.mp3',
		},
	});

	const [isOn, setIsOn] = createSignal(false);
	const [isPlaying, setIsPlaying] = createSignal(false);
	let playbackGeneration = 0;

	const tick = (currentTime: number, time: FooTime): void => {
		const div = signatureService.div();

		for (const { note, velocity, offsetSeconds } of getMetronomeNotes(
			signatureService.num(),
			div,
			time,
			tempoService.bpm(),
		)) {
			sampler.triggerAttackRelease(note, `${div}n`, currentTime + offsetSeconds, velocity);
		}
	};

	createTransportSchedule(transportService, tick, 'beat', () => isOn());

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
		setIsOn(true);
		setIsPlaying(true);
	}

	function stop(): void {
		playbackGeneration += 1;
		setIsOn(false);
		setIsPlaying(false);
		transportService.stop();
	}

	const currentBeat = (): number => {
		const t = transportService.time();

		return t.measure < 0 ? 1 : t.beat + 1;
	};

	return {
		isPlaying,
		currentBeat,
		start,
		stop,
		isReady,
	};
}
