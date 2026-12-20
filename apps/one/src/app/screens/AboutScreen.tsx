import { Button, Display, Surface } from '@no-comply/standard-ui';
import { useNavigate } from '@solidjs/router';
import { type Component } from 'solid-js';

export const AboutScreen: Component = () => {
	const navigate = useNavigate();

	function handleReturnToVisualizationPress(): void {
		navigate('/');
	}

	return (
		<Surface tag="main" aria-label="About" variant="stage" stretch="height">
			<Display level={1}>About Metro One</Display>
			<p>Metro One is a metronome application.</p>
			<Button onPress={handleReturnToVisualizationPress}>Back to Visualization</Button>
		</Surface>
	);
};
