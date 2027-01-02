import { Button } from '@no-comply/standard-ui';
import { type Component, Show, createSignal } from 'solid-js';

import { useAudioServices } from '../../providers/AudioServices';

import styles from './PlayPauseOverlay.module.scss';

export type PlayPauseOverlayProps = {
	beatsPerMeasure: number;
	currentBeat: number;
};

export const PlayPauseOverlay: Component<PlayPauseOverlayProps> = props => {
	const { metronomeService } = useAudioServices();
	const [hasStartError, setHasStartError] = createSignal(false);

	async function handleStartPress(): Promise<void> {
		if (metronomeService.isPlaying()) {
			return;
		}
		setHasStartError(false);
		try {
			await metronomeService.start();
		} catch {
			setHasStartError(true);
		}
	}

	function handleStopPress(): void {
		metronomeService.stop();
		setHasStartError(false);
	}

	function handleTogglePress(): void {
		if (metronomeService.isPlaying()) {
			handleStopPress();
		} else {
			handleStartPress();
		}
	}

	return (
		<div class={styles.PlayPauseOverlay} data-play-pause-overlay>
			<p aria-live="polite">{metronomeService.isPlaying() ? 'Playing' : 'Stopped'}</p>
			<p>
				Beat {props.currentBeat} of {props.beatsPerMeasure}
			</p>
			<Show when={hasStartError()}>
				<p role="alert">Failed to start metronome.</p>
			</Show>
			<Button onPress={handleTogglePress}>{metronomeService.isPlaying() ? 'Pause' : 'Play'}</Button>
		</div>
	);
};
