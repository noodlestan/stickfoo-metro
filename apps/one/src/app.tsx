import { SystemContextProvider } from '@no-comply/solid-contexts';
import { Router } from '@solidjs/router';

import { AppRoot } from './app/index';
import { Routes } from './app/navigation';

export default function App() {
	return (
		<SystemContextProvider>
			<Router root={AppRoot}>
				<Routes />
			</Router>
		</SystemContextProvider>
	);
}
