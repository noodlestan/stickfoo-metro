import { useNavigate } from '@solidjs/router';
import { Button, Display, Surface } from '@no-comply/standard-ui';
import { createSignal, type Component } from 'solid-js';

import { SettingsDialog, SettingsTrigger } from '../settings';

export const VisualizationScreen: Component = () => {
	const [isSettingsOpen, setSettingsOpen] = createSignal(false);
	const navigate = useNavigate();

	function handleOpenSettings(): void {
		setSettingsOpen(true);
	}

	function handleOpenAboutPress(): void {
		navigate('/about');
	}

	function handleCloseSettings(): void {
		setSettingsOpen(false);
	}

	return (
		<Surface tag="main" aria-label="Visualization" variant="stage" stretch="height">
			<Display level={1}>Metro One</Display>
			<Button>Start metronome</Button>
			<Button onPress={handleOpenAboutPress}>About</Button>
			<SettingsTrigger isExpanded={isSettingsOpen()} onOpen={handleOpenSettings} />
			<SettingsDialog show={isSettingsOpen()} onClose={handleCloseSettings} />
			<div data-visualization-content />
		</Surface>
	);
};
