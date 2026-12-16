import { Route } from '@solidjs/router';
import { type Component } from 'solid-js';

import { AboutScreen, VisualizationScreen } from '../screens';

export const Routes: Component = () => {
	return (
		<>
			<Route path="/" component={VisualizationScreen} />
			<Route path="/about" component={AboutScreen} />
		</>
	);
};
