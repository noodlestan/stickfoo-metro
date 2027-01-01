import { Button, Display } from '@no-comply/standard-ui';
import { useNavigate } from '@solidjs/router';
import { type Component, Show, createSignal } from 'solid-js';

import { currentMeasureService } from '../audio/services/CurrentMeasure';
import { metronomeService } from '../audio/services/Metronome';
import { signatureService } from '../audio/services/Signature';
import { transportService } from '../audio/services/Transport';
import { BeatSpaces, Flash } from '../flash';
import { SettingsDialog, SettingsTrigger } from '../settings';

export const VisualizationScreen: Component = () => {
	const [isSettingsOpen, setSettingsOpen] = createSignal(false);
	const [hasStartError, setHasStartError] = createSignal(false);
	const navigate = useNavigate();

	function handleOpenSettings(): void {
		setSettingsOpen(true);
	}

	function handleOpenAboutPress(): void {
		navigate('/about');
	}

	function handleCloseSettings(): void {
		setSettingsOpen(false);
	}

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

	const beatsPerMeasure = (): number =>
		transportService.isPlaying()
			? signatureService.num()
			: (currentMeasureService.currentMeasure()?.signature.num ?? signatureService.num());

	const currentBeat = (): number => {
		const time = transportService.time();

		return time.measure < 0 ? 1 : Math.min(time.beat + 1, beatsPerMeasure());
	};

	return (
		<Flash
			beatSpaces={<BeatSpaces beatsPerMeasure={beatsPerMeasure()} currentBeat={currentBeat()} />}
			controls={
				<>
					<Display level={1}>Metro One</Display>
					<p aria-live="polite">{metronomeService.isPlaying() ? 'Playing' : 'Stopped'}</p>
					<p>
						Beat {currentBeat()} of {beatsPerMeasure()}
					</p>
					<Show when={hasStartError()}>
						<p role="alert">Failed to start metronome.</p>
					</Show>
					<Button disabled={metronomeService.isPlaying()} onPress={handleStartPress}>
						Start metronome
					</Button>
					<Button disabled={!metronomeService.isPlaying()} onPress={handleStopPress}>
						Stop metronome
					</Button>
					<Button onPress={handleOpenAboutPress}>About</Button>
					<SettingsTrigger isExpanded={isSettingsOpen()} onOpen={handleOpenSettings} />
					<SettingsDialog show={isSettingsOpen()} onClose={handleCloseSettings} />
				</>
			}
		/>
	);
};
