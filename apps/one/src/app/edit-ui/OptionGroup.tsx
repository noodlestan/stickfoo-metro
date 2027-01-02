import { Button } from '@no-comply/standard-ui';
import { type Component, type JSX, Show, createSignal } from 'solid-js';

import styles from './OptionGroup.module.scss';

export type OptionGroupProps = {
	title: string;
	expandedByDefault?: boolean;
	children: JSX.Element;
};

export const OptionGroup: Component<OptionGroupProps> = props => {
	const [isExpanded, setExpanded] = createSignal(props.expandedByDefault ?? false);

	function handleToggle(): void {
		setExpanded(expanded => !expanded);
	}

	return (
		<div class={styles.OptionGroup}>
			<Button aria-expanded={isExpanded()} onPress={handleToggle}>
				{props.title}
			</Button>
			<Show when={isExpanded()}>
				<div class={styles.Content} data-option-group-content>
					{props.children}
				</div>
			</Show>
		</div>
	);
};
