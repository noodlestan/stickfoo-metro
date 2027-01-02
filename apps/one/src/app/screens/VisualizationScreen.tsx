import { useNavigate } from '@solidjs/router';
import { type Component, Show, createEffect, createSignal } from 'solid-js';

import { useAudioServices } from '../../providers/AudioServices';
import { EditUI } from '../edit-ui/EditUI';
import { BeatSpaces, Flash } from '../flash';
import { DEFAULT_FLASH_BEAT_OPTIONS, type FlashBeatOptions } from '../flash/BeatSpaces';
import {
	AppSettings,
	FlashOptions,
	LedOptionsView,
	OptionsBar,
	PlayPauseOverlay,
	VisualisationOptionsDrawer,
} from '../shell';
import { loadAppSettings, saveAppSettings } from '../shell/appSettings';
import type { VisualisationId } from '../shell/types';
import { DEFAULT_LED_OPTIONS, type LedOptions, LedSpaces } from '../visualisations/leds/LedSpaces';

import styles from './VisualizationScreen.module.scss';

export const VisualizationScreen: Component = () => {
	const { metronomeService, signatureService, transportService } = useAudioServices();
	const [isEditing, setEditing] = createSignal(false);
	const [isOptionsOpen, setOptionsOpen] = createSignal(false);
	const [isOptionsPinned, setOptionsPinned] = createSignal(false);
	const initialSettings = loadAppSettings();
	const [visualisation, setVisualisation] = createSignal<VisualisationId>(
		initialSettings.defaultVisualisation,
	);
	const [defaultVisualisation, setDefaultVisualisation] = createSignal<VisualisationId>(
		initialSettings.defaultVisualisation,
	);
	const [isAppSettingsOpen, setAppSettingsOpen] = createSignal(false);
	const [flashOptions, setFlashOptions] = createSignal<FlashBeatOptions>(
		DEFAULT_FLASH_BEAT_OPTIONS,
	);
	const [ledOptions, setLedOptions] = createSignal<LedOptions>(DEFAULT_LED_OPTIONS);
	const [isDrawerOpen, setDrawerOpen] = createSignal(false);
	const navigate = useNavigate();

	let stageElement: HTMLElement | undefined;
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

	function handleToggleDrawer(): void {
		setDrawerOpen(open => !open);
	}

	function handleCloseDrawer(): void {
		setDrawerOpen(false);
		// Restore focus to the drawer toggle while the options bar is mounted;
		// otherwise fall back to the persistent Options toggle.
		const visualisationOptionsToggle = stageElement?.querySelector<HTMLButtonElement>(
			'[data-viz-options-toggle]',
		);
		if (visualisationOptionsToggle) {
			visualisationOptionsToggle.focus();
			return;
		}
		const optionsToggle = stageElement?.querySelector<HTMLButtonElement>('[data-options-toggle]');
		optionsToggle?.focus();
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

	function handleToggleAppSettings(): void {
		setAppSettingsOpen(open => !open);
	}

	function handleCloseAppSettings(): void {
		setAppSettingsOpen(false);
	}

	function handleDefaultVisualisationChange(next: VisualisationId): void {
		setDefaultVisualisation(next);
		setVisualisation(next);
		saveAppSettings({ defaultVisualisation: next });
	}

	const beatsPerMeasure = (): number => signatureService.num();

	return (
		<div
			ref={element => {
				stageElement = element;
			}}
			class={styles.Stage}
			data-shell-stage
			data-visualisation-mode={visualisation()}
			data-drawer-open={String(isDrawerOpen())}
		>
			<h1 class={styles.VisuallyHidden}>Metro One</h1>
			<Show
				when={!isAppSettingsOpen()}
				fallback={
					<AppSettings
						defaultVisualisation={defaultVisualisation()}
						onDefaultVisualisationChange={handleDefaultVisualisationChange}
						onClose={handleCloseAppSettings}
					/>
				}
			>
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
										options={flashOptions()}
									/>
								}
							>
								<LedSpaces
									beatsPerMeasure={beatsPerMeasure()}
									currentBeat={metronomeService.currentBeat()}
									loopCount={transportService.loopCount()}
									options={ledOptions()}
								/>
							</Show>
						}
					/>
					<VisualisationOptionsDrawer isOpen={isDrawerOpen()} onClose={handleCloseDrawer}>
						<Show
							when={visualisation() === 'leds'}
							fallback={<FlashOptions options={flashOptions()} onChange={setFlashOptions} />}
						>
							<LedOptionsView options={ledOptions()} onChange={setLedOptions} />
						</Show>
					</VisualisationOptionsDrawer>
				</Show>
			</Show>
			<OptionsBar
				isOpen={isOptionsOpen()}
				isPinned={isOptionsPinned()}
				isEditing={isEditing()}
				isDrawerOpen={isDrawerOpen()}
				isAppSettingsOpen={isAppSettingsOpen()}
				visualisation={visualisation()}
				onToggleOpen={handleToggleOptions}
				onTogglePin={handleTogglePin}
				onToggleEditing={handleToggleEditing}
				onToggleDrawer={handleToggleDrawer}
				onToggleAppSettings={handleToggleAppSettings}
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
