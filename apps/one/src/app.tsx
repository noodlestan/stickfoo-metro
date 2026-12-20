import { SystemContextProvider } from '@no-comply/solid-contexts';
import { Router } from '@solidjs/router';
import type { Component } from 'solid-js';

import { AppRoot } from './app/index';
import { Routes } from './app/navigation';

const App: Component = () => {
	return (
		<SystemContextProvider>
			<Router root={AppRoot}>
				<Routes />
			</Router>
		</SystemContextProvider>
	);
};

export default App;
