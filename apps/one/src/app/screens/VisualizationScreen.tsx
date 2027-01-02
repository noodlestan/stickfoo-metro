import { useNavigate } from '@solidjs/router';
import { type Component, Show, createEffect, createSignal } from 'solid-js';

import { useAudioServices } from '../../providers/AudioServices';
import { EditUI } from '../edit-ui/EditUI';
import { BeatSpaces, Flash } from '../flash';
import { OptionsBar, PlayPauseOverlay } from '../shell';
import type { VisualisationId } from '../shell/types';
import { LedSpaces } from '../visualisations/leds/LedSpaces';

import styles from './VisualizationScreen.module.scss';

export const VisualizationScreen: Component = () => {
	const { metronomeService, signatureService, transportService } = useAudioServices();
	const [isEditing, setEditing] = createSignal(false);
	const [isOptionsOpen, setOptionsOpen] = createSignal(false);
	const [isOptionsPinned, setOptionsPinned] = createSignal(false);
	const [visualisation, setVisualisation] = createSignal<VisualisationId>('flash');
	const navigate = useNavigate();

	let editStageElement: HTMLElement | undefined;

	createEffect(() => {
		if (isEditing() && editStageElement) {
			editStageElement.focus();
		}
	});

	function handleToggleEditing(): void {
		setEditing(editing => {
			const next = !editing;
			if (next) {
				setOptionsOpen(false);
			}
			return next;
		});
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
			<Show
				when={!isEditing()}
				fallback={
					<section
						ref={element => {
							editStageElement = element;
						}}
						class={styles.EditStage}
						aria-label="Edit"
						data-edit-stage
						tabindex="-1"
					>
						<EditUI />
					</section>
				}
			>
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
			</Show>
			<OptionsBar
				isOpen={isOptionsOpen()}
				isPinned={isOptionsPinned()}
				isEditing={isEditing()}
				visualisation={visualisation()}
				onToggleOpen={handleToggleOptions}
				onTogglePin={handleTogglePin}
				onToggleEditing={handleToggleEditing}
				onAboutPress={handleOpenAboutPress}
				onVisualisationChange={setVisualisation}
			/>
			<PlayPauseOverlay
				beatsPerMeasure={beatsPerMeasure()}
				currentBeat={metronomeService.currentBeat()}
			/>
		</div>
	);
};
