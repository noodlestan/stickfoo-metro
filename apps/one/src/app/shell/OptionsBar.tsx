import { Button, Field, Flex, RangeInput } from '@no-comply/standard-ui';
import { type Component, Show } from 'solid-js';

import { useAudioServices } from '../../providers/AudioServices';
import { MAX_BPM, MIN_BPM } from '../audio/services/Tempo';

import styles from './OptionsBar.module.scss';

export type OptionsBarProps = {
	isOpen: boolean;
	isPinned: boolean;
	isSettingsOpen: boolean;
	onToggleOpen: () => void;
	onTogglePin: () => void;
	onOpenSettings: () => void;
	onAboutPress: () => void;
};

function parseNumber(value: string): number | undefined {
	const parsed = Number(value);
	return value.trim() === '' || !Number.isFinite(parsed) ? undefined : parsed;
}

export const OptionsBar: Component<OptionsBarProps> = props => {
	const { tempoService } = useAudioServices();
	let barElement: HTMLDivElement | undefined;

	function handleMouseLeave(): void {
		if (props.isSettingsOpen) {
			return;
		}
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

	function handleDecreaseTempo(): void {
		tempoService.setBpm(tempoService.bpm() - 1);
	}

	function handleIncreaseTempo(): void {
		tempoService.setBpm(tempoService.bpm() + 1);
	}

	return (
		<div class={styles.Options} data-shell-options onMouseLeave={handleMouseLeave}>
			<Button aria-expanded={props.isOpen} onPress={props.onToggleOpen}>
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
					<Button
						aria-haspopup="dialog"
						aria-expanded={props.isSettingsOpen}
						onPress={props.onOpenSettings}
					>
						Settings
					</Button>
					<Button onPress={props.onAboutPress}>About</Button>
					<Button onPress={props.onTogglePin}>{props.isPinned ? 'Unpin' : 'Pin'}</Button>
				</div>
			</Show>
		</div>
	);
};
