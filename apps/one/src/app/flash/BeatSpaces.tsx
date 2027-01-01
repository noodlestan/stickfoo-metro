import { type Component, For } from 'solid-js';

import styles from './BeatSpaces.module.scss';

export type BeatState = 'is-current' | 'is-previous' | 'is-upcoming';

export type BeatSpacesProps = {
	beatsPerMeasure: number;
	currentBeat?: number;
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
	const beatNumbers = () => Array.from({ length: props.beatsPerMeasure }, (_, index) => index + 1);

	return (
		<ol class={styles.BeatSpaces} aria-label="Beats" style={{ '--__beats': props.beatsPerMeasure }}>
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
