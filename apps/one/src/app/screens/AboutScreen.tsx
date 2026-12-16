import { useNavigate } from '@solidjs/router';
import { Button } from '@no-comply/standard-ui';
import { type Component } from 'solid-js';

export const AboutScreen: Component = () => {
	const navigate = useNavigate();

	function handleReturnToVisualizationPress(): void {
		navigate('/');
	}

	return (
		<main aria-label="About">
			<h1>About Metro One</h1>
			<p>Metro One is a metronome application.</p>
			<Button onPress={handleReturnToVisualizationPress}>Back to Visualization</Button>
		</main>
	);
};
