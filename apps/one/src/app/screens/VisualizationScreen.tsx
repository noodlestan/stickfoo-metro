import { useNavigate } from '@solidjs/router';
import { type Component, Show, createSignal } from 'solid-js';

import { useAudioServices } from '../../providers/AudioServices';
import { BeatSpaces, Flash } from '../flash';
import { SettingsDialog } from '../settings';
import { OptionsBar, PlayPauseOverlay } from '../shell';
import type { VisualisationId } from '../shell/types';
import { LedSpaces } from '../visualisations/leds/LedSpaces';

import styles from './VisualizationScreen.module.scss';

export const VisualizationScreen: Component = () => {
	const { metronomeService, signatureService, transportService } = useAudioServices();
	const [isSettingsOpen, setSettingsOpen] = createSignal(false);
	const [isOptionsOpen, setOptionsOpen] = createSignal(false);
	const [isOptionsPinned, setOptionsPinned] = createSignal(false);
	const [visualisation, setVisualisation] = createSignal<VisualisationId>('flash');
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
		<div class={styles.Stage} data-shell-stage data-visualisation-mode={visualisation()}>
			<h1 class={styles.VisuallyHidden}>Metro One</h1>
			<Flash
				beatSpaces={
					<Show
						when={visualisation() === 'leds'}
						fallback={
							<BeatSpaces
								beatsPerMeasure={beatsPerMeasure()}
								currentBeat={metronomeService.currentBeat()}
							/>
						}
					>
						<LedSpaces
							beatsPerMeasure={beatsPerMeasure()}
							currentBeat={metronomeService.currentBeat()}
							loopCount={transportService.loopCount()}
						/>
					</Show>
				}
			/>
			<OptionsBar
				isOpen={isOptionsOpen()}
				isPinned={isOptionsPinned()}
				isSettingsOpen={isSettingsOpen()}
				visualisation={visualisation()}
				onToggleOpen={handleToggleOptions}
				onTogglePin={handleTogglePin}
				onOpenSettings={handleOpenSettings}
				onAboutPress={handleOpenAboutPress}
				onVisualisationChange={setVisualisation}
			/>
			<PlayPauseOverlay
				beatsPerMeasure={beatsPerMeasure()}
				currentBeat={metronomeService.currentBeat()}
			/>
			<SettingsDialog show={isSettingsOpen()} onClose={handleCloseSettings} />
		</div>
	);
};
