import { Button } from '@no-comply/standard-ui';
import { type Component } from 'solid-js';

export const VisualizationScreen: Component = () => {
	return (
		<main aria-label="Visualization">
			<h1>Metro One</h1>
			<Button>Start metronome</Button>
			<div data-visualization-content />
		</main>
	);
};
