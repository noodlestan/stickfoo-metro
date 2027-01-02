import { Button, Field, Flex, RangeInput, Select } from '@no-comply/standard-ui';
import { type Component, For, Show } from 'solid-js';

import { useAudioServices } from '../../providers/AudioServices';
import { MAX_BPM, MIN_BPM } from '../audio/services/Tempo';

import styles from './OptionsBar.module.scss';
import type { VisualisationId } from './types';

export type OptionsBarProps = {
	isOpen: boolean;
	isPinned: boolean;
	isEditing: boolean;
	isDrawerOpen: boolean;
	isAppSettingsOpen: boolean;
	visualisation: VisualisationId;
	onToggleOpen: () => void;
	onTogglePin: () => void;
	onToggleEditing: () => void;
	onToggleDrawer: () => void;
	onToggleAppSettings: () => void;
	onAboutPress: () => void;
	onVisualisationChange: (visualisation: VisualisationId) => void;
};

const VISUALISATION_HAS_OPTIONS: Record<VisualisationId, boolean> = {
	flash: true,
	leds: true,
};

function parseNumber(value: string): number | undefined {
	const parsed = Number(value);
	return value.trim() === '' || !Number.isFinite(parsed) ? undefined : parsed;
}

export const OptionsBar: Component<OptionsBarProps> = props => {
	const { tempoService, modeService } = useAudioServices();
	let barElement: HTMLDivElement | undefined;

	const hasVisualisationOptions = (): boolean => VISUALISATION_HAS_OPTIONS[props.visualisation];

	function handleMouseLeave(): void {
		if (barElement?.contains(document.activeElement)) {
			return;
		}
		if (!props.isPinned && props.isOpen) {
			props.onToggleOpen();
		}
	}

	function handleTempoChange(value: string): void {
		const bpm = parseNumber(value);
		if (bpm !== undefined) {
			tempoService.setBpm(bpm);
		}
	}

	function handleModeChange(value: string): void {
		if (value === 'metro' || value === 'pattern') {
			modeService.setMode(value);
		}
	}

	function handleDecreaseTempo(): void {
		tempoService.setBpm(tempoService.bpm() - 1);
	}

	function handleIncreaseTempo(): void {
		tempoService.setBpm(tempoService.bpm() + 1);
	}

	function handleVisualisationChange(value: string): void {
		if (value === 'flash' || value === 'leds') {
			props.onVisualisationChange(value);
		}
	}

	return (
		<div class={styles.Options} data-shell-options onMouseLeave={handleMouseLeave}>
			<Button data-options-toggle aria-expanded={props.isOpen} onPress={props.onToggleOpen}>
				Options
			</Button>
			<Show when={props.isOpen}>
				<div
					ref={element => {
						barElement = element;
					}}
					class={styles.Bar}
					data-options-bar
					role="region"
					aria-label="Options bar"
				>
					<Flex gap="s" align="center">
						<Button aria-label="Decrease tempo" onPress={handleDecreaseTempo}>
							−
						</Button>
						<Field label="Tempo (BPM)">
							{({ field }) => (
								<RangeInput
									{...field.$input}
									value={String(tempoService.bpm())}
									min={MIN_BPM}
									max={MAX_BPM}
									step={1}
									onValueChange={handleTempoChange}
								/>
							)}
						</Field>
						<Button aria-label="Increase tempo" onPress={handleIncreaseTempo}>
							+
						</Button>
						<span>{tempoService.bpm()} BPM</span>
					</Flex>
					<Field label="Mode">
						{({ field }) => (
							<Select
								id={field.$input.id}
								value={modeService.mode()}
								onValueChange={handleModeChange}
							>
								<For each={['metro', 'pattern'] as const}>
									{mode => <option value={mode}>{mode === 'metro' ? 'Metro' : 'Pattern'}</option>}
								</For>
							</Select>
						)}
					</Field>
					<Field label="Visualisation">
						{({ field }) => (
							<Select
								id={field.$input.id}
								value={props.visualisation}
								onValueChange={handleVisualisationChange}
							>
								<For each={['flash', 'leds'] as const}>
									{visualisation => (
										<option value={visualisation}>
											{visualisation === 'flash' ? 'Flash' : 'LEDs'}
										</option>
									)}
								</For>
							</Select>
						)}
					</Field>
					<Button aria-expanded={props.isEditing} onPress={props.onToggleEditing}>
						{props.isEditing ? 'Visualisation' : 'Edit'}
					</Button>
					<Show when={hasVisualisationOptions()}>
						<Button
							data-viz-options-toggle
							aria-expanded={props.isDrawerOpen}
							onPress={props.onToggleDrawer}
						>
							Visualisation options
						</Button>
					</Show>
					<Button aria-expanded={props.isAppSettingsOpen} onPress={props.onToggleAppSettings}>
						Settings
					</Button>
					<Button onPress={props.onAboutPress}>About</Button>
					<Button onPress={props.onTogglePin}>{props.isPinned ? 'Unpin' : 'Pin'}</Button>
				</div>
			</Show>
		</div>
	);
};
