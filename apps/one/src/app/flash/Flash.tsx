import { Surface } from '@no-comply/standard-ui';
import { type Component, type JSX } from 'solid-js';

import styles from './Flash.module.scss';

export type FlashProps = {
	beatSpaces?: JSX.Element;
};

export const Flash: Component<FlashProps> = props => {
	return (
		<Surface
			tag="main"
			aria-label="Visualization"
			variant="stage"
			stretch="height"
			classList={{ [styles.Flash]: true }}
		>
			<section class={styles['-BeatSpaces']} aria-label="Beat spaces" data-flash-beat-spaces>
				{props.beatSpaces}
			</section>
		</Surface>
	);
};
