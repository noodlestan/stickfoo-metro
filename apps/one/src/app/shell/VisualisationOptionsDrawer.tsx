import { Button } from '@no-comply/standard-ui';
import { type Component, type JSX, Show, createEffect } from 'solid-js';

import styles from './VisualisationOptionsDrawer.module.scss';

export type VisualisationOptionsDrawerProps = {
	isOpen: boolean;
	onClose: () => void;
	children: JSX.Element;
};

export const VisualisationOptionsDrawer: Component<VisualisationOptionsDrawerProps> = props => {
	let drawerElement: HTMLElement | undefined;

	createEffect(() => {
		if (props.isOpen) {
			drawerElement?.querySelector<HTMLButtonElement>('button')?.focus();
		}
	});

	return (
		<Show when={props.isOpen}>
			<section
				id="viz-options-drawer"
				ref={element => {
					drawerElement = element;
				}}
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
