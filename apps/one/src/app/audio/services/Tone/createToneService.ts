import { createSignal } from 'solid-js';

import { type ToneService } from './types';

export function createToneService(): ToneService {
	const [isReady, setIsReady] = createSignal(false);
	let startPromise: Promise<void> | undefined;

	async function startToneContext(): Promise<void> {
		const Tone = await import('tone');

		await Tone.context.resume();
		Tone.getTransport().timeSignature = 1;
		setIsReady(true);
	}

	async function start(): Promise<void> {
		if (isReady()) {
			return;
		}

		if (startPromise === undefined) {
			startPromise = startToneContext();
		}

		try {
			await startPromise;
		} finally {
			startPromise = undefined;
		}
	}

	return {
		isReady,
		start,
	};
}
