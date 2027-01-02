import { useNavigate } from '@solidjs/router';
import { type Component, createSignal } from 'solid-js';

import { useAudioServices } from '../../providers/AudioServices';
import { BeatSpaces, Flash } from '../flash';
import { SettingsDialog } from '../settings';
import { OptionsBar, PlayPauseOverlay } from '../shell';

import styles from './VisualizationScreen.module.scss';

export const VisualizationScreen: Component = () => {
	const { metronomeService, signatureService } = useAudioServices();
	const [isSettingsOpen, setSettingsOpen] = createSignal(false);
	const [isOptionsOpen, setOptionsOpen] = createSignal(false);
	const [isOptionsPinned, setOptionsPinned] = createSignal(false);
	const navigate = useNavigate();

	function handleOpenSettings(): void {
		setSettingsOpen(true);
	}

	function handleCloseSettings(): void {
		setSettingsOpen(false);
	}

	function handleOpenAboutPress(): void {
		navigate('/about');
	}

	function handleToggleOptions(): void {
		setOptionsOpen(open => !open);
	}

	function handleTogglePin(): void {
		setOptionsPinned(pinned => !pinned);
	}

	const beatsPerMeasure = (): number => signatureService.num();

	return (
		<div class={styles.Stage} data-shell-stage>
			<h1 class={styles.VisuallyHidden}>Metro One</h1>
			<Flash
				beatSpaces={
					<BeatSpaces
						beatsPerMeasure={beatsPerMeasure()}
						currentBeat={metronomeService.currentBeat()}
					/>
				}
			/>
			<OptionsBar
				isOpen={isOptionsOpen()}
				isPinned={isOptionsPinned()}
				isSettingsOpen={isSettingsOpen()}
				onToggleOpen={handleToggleOptions}
				onTogglePin={handleTogglePin}
				onOpenSettings={handleOpenSettings}
				onAboutPress={handleOpenAboutPress}
			/>
			<PlayPauseOverlay
				beatsPerMeasure={beatsPerMeasure()}
				currentBeat={metronomeService.currentBeat()}
			/>
			<SettingsDialog show={isSettingsOpen()} onClose={handleCloseSettings} />
		</div>
	);
};
