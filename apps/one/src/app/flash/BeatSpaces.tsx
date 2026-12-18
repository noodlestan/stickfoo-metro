import { For, type Component } from 'solid-js';

import styles from './BeatSpaces.module.scss';

export type BeatSpacesProps = {
	beatsPerMeasure: number;
};

export const BeatSpaces: Component<BeatSpacesProps> = props => {
	const beatNumbers = () => Array.from({ length: props.beatsPerMeasure }, (_, index) => index + 1);

	return (
		<ol class={styles.BeatSpaces} aria-label="Beats">
			<For each={beatNumbers()}>{beat => <li class={styles['-Space']}>{beat}</li>}</For>
		</ol>
	);
};
