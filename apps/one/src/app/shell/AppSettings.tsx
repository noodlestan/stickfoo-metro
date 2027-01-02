import { Button, Display, Field, Flex, Select } from '@no-comply/standard-ui';
import { type Component, For } from 'solid-js';

import styles from './AppSettings.module.scss';
import type { VisualisationId } from './types';

export type AppSettingsProps = {
	defaultVisualisation: VisualisationId;
	onDefaultVisualisationChange: (visualisation: VisualisationId) => void;
	onClose: () => void;
};

export const AppSettings: Component<AppSettingsProps> = props => {
	function handleDefaultVisualisationChange(value: string): void {
		if (value === 'flash' || value === 'leds') {
			props.onDefaultVisualisationChange(value);
		}
	}

	return (
		<section class={styles.AppSettings} data-app-settings aria-label="App Settings">
			<Display level={2}>App Settings</Display>
			<Flex direction="column" gap="m">
				<Field label="Default visualisation">
					{({ field }) => (
						<Select
							id={field.$input.id}
							value={props.defaultVisualisation}
							onValueChange={handleDefaultVisualisationChange}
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
				<Button onPress={props.onClose}>Close</Button>
			</Flex>
		</section>
	);
};
