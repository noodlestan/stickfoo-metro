import { Button } from '@no-comply/standard-ui';
import { createSignal, type Component } from 'solid-js';

import { SettingsDialog, SettingsTrigger } from '../settings';

export const VisualizationScreen: Component = () => {
	const [isSettingsOpen, setSettingsOpen] = createSignal(false);

	function handleOpenSettings(): void {
		setSettingsOpen(true);
	}

	function handleCloseSettings(): void {
		setSettingsOpen(false);
	}

	return (
		<main aria-label="Visualization">
			<h1>Metro One</h1>
			<Button>Start metronome</Button>
			<SettingsTrigger isExpanded={isSettingsOpen()} onOpen={handleOpenSettings} />
			<SettingsDialog show={isSettingsOpen()} onClose={handleCloseSettings} />
			<div data-visualization-content />
		</main>
	);
};
