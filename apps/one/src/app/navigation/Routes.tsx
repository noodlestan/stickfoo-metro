import { Route } from '@solidjs/router';
import { type Component } from 'solid-js';

import { VisualizationScreen } from '../screens';

export const Routes: Component = () => {
	return <Route path="/" component={VisualizationScreen} />;
};
