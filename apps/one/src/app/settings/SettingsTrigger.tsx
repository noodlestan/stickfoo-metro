import { Button } from '@no-comply/standard-ui';
import { type Component } from 'solid-js';

import type { SettingsTriggerProps } from './types';

export const SettingsTrigger: Component<SettingsTriggerProps> = props => {
	return (
		<Button aria-haspopup="dialog" aria-expanded={props.isExpanded} onPress={props.onOpen}>
			Settings
		</Button>
	);
};
