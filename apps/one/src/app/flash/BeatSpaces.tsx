import { type Component, For } from 'solid-js';

import styles from './BeatSpaces.module.scss';

export type BeatState = 'is-current' | 'is-previous' | 'is-upcoming';

export type FlashBeatOptions = {
	currentColour: string;
	previousColour: string;
	upcomingColour: string;
	numberColour: string;
	numberWeight: number;
	numberScaleVmin: number;
};

export type BeatSpacesProps = {
	beatsPerMeasure: number;
	currentBeat?: number;
	options?: FlashBeatOptions;
};

export const DEFAULT_FLASH_BEAT_OPTIONS: FlashBeatOptions = {
	currentColour: '#ffffff',
	previousColour: '#808080',
	upcomingColour: '#000000',
	numberColour: '#ff0000',
	numberWeight: 700,
	numberScaleVmin: 70,
};

export function getBeatState(beat: number, currentBeat: number): BeatState {
	if (beat === currentBeat) {
		return 'is-current';
	}
	if (beat < currentBeat) {
		return 'is-previous';
	}
	return 'is-upcoming';
}

export const BeatSpaces: Component<BeatSpacesProps> = props => {
	const options = (): FlashBeatOptions => props.options ?? DEFAULT_FLASH_BEAT_OPTIONS;
	const beatNumbers = () => Array.from({ length: props.beatsPerMeasure }, (_, index) => index + 1);

	return (
		<ol
			class={styles.BeatSpaces}
			aria-label="Beats"
			style={{
				'--__beats': props.beatsPerMeasure,
				'--__beat-current': options().currentColour,
				'--__beat-previous': options().previousColour,
				'--__beat-upcoming': options().upcomingColour,
				'--__beat-number-colour': options().numberColour,
				'--__beat-number-weight': String(options().numberWeight),
				'--__beat-number-vmin': String(options().numberScaleVmin),
			}}
		>
			<For each={beatNumbers()}>
				{beat => (
					<li class={styles['-Space']} data-state={getBeatState(beat, props.currentBeat ?? 1)}>
						{beat}
					</li>
				)}
			</For>
		</ol>
	);
};
