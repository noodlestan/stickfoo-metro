import { createSignal } from 'solid-js';

import type { FooTime } from '../../types';
import { createTransportSchedule } from '../Transport/createTransportSchedule';

import { getMetronomeNotes } from './private/getMetronomeNotes';
import type { MetronomeService, MetronomeServiceDependencies } from './types';

export function createMetronomeService(
	dependencies: MetronomeServiceDependencies,
): MetronomeService {
	const { toneService, signatureService, samplerService, transportService, modeService } =
		dependencies;

	const { isReady, sampler } = samplerService.createSampler({
		map: {
			C1: '/audio/metronome/click.wav',
			C2: '/audio/metronome/wood.mp3',
		},
	});

	const [isOn, setIsOn] = createSignal(false);
	let playbackGeneration = 0;

	const tick = (currentTime: number, time: FooTime): void => {
		const div = signatureService.div();

		for (const { note, velocity } of getMetronomeNotes(signatureService.num(), div, time)) {
			sampler.triggerAttackRelease(note, `${div}n`, currentTime, velocity);
		}
	};

	createTransportSchedule(
		transportService,
		tick,
		'beat',
		() => isOn() && modeService.mode() === 'metro',
	);

	async function start(): Promise<void> {
		if (transportService.isPlaying()) {
			return;
		}

		const generation = playbackGeneration;
		await toneService.start();

		if (generation !== playbackGeneration || transportService.isPlaying()) {
			return;
		}

		transportService.start();
		setIsOn(true);
	}

	function stop(): void {
		playbackGeneration += 1;
		setIsOn(false);
		transportService.stop();
	}

	const currentBeat = (): number => {
		const t = transportService.time();

		return t.measure < 0 ? 1 : Math.min(t.beat + 1, signatureService.num());
	};

	return {
		isPlaying: transportService.isPlaying,
		currentBeat,
		start,
		stop,
		isReady,
	};
}
