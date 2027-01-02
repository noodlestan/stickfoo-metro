import { Button } from '@no-comply/standard-ui';
import { type Component, type JSX, Show } from 'solid-js';

import styles from './VisualisationOptionsDrawer.module.scss';

export type VisualisationOptionsDrawerProps = {
	isOpen: boolean;
	onClose: () => void;
	children: JSX.Element;
};

export const VisualisationOptionsDrawer: Component<VisualisationOptionsDrawerProps> = props => {
	return (
		<Show when={props.isOpen}>
			<section
				id="viz-options-drawer"
				class={styles.Drawer}
				data-viz-drawer
				aria-label="Visualisation options"
			>
				<Button aria-label="Close visualisation options" onPress={props.onClose}>
					Close
				</Button>
				{props.children}
			</section>
		</Show>
	);
};
