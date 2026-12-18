import { useNavigate } from '@solidjs/router';
import { Button, Display, Surface } from '@no-comply/standard-ui';
import { createSignal, Show, type Component } from 'solid-js';

import { metronomeService } from '../audio/services/Metronome';
import { signatureService } from '../audio/services/Signature';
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

	return (
		<Surface tag="main" aria-label="Visualization" variant="stage" stretch="height">
			<Display level={1}>Metro One</Display>
			<p>
				Beat {metronomeService.currentBeat()} of {signatureService.num()}
			</p>
			<p aria-live="polite">{metronomeService.isPlaying() ? 'Playing' : 'Stopped'}</p>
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
			<div data-visualization-content />
		</Surface>
	);
};
