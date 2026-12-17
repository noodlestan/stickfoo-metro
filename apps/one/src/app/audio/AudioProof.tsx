import { Button } from '@no-comply/standard-ui';
import { type Component } from 'solid-js';

import { toneService } from './services/Tone';

export const AudioProof: Component = () => {
	async function handlePlayTestTone(): Promise<void> {
		await toneService.start();

		const Tone = await import('tone');

		const oscillator = new Tone.Oscillator(440, 'sine');
		oscillator.toDestination();
		oscillator.start();
		oscillator.stop('+0.2');
	}

	return <Button onPress={handlePlayTestTone}>Play test tone</Button>;
};
