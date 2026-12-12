import { Button } from '@no-comply/standard-ui';
import { type Component } from 'solid-js';

import { AppServicesProvider, UIRootProvider } from '../providers';

export const AppRoot: Component = () => {
	return (
		<AppServicesProvider>
			<UIRootProvider defaultCtxId={{ ctxId: 'metro-one' }}>
				<main>
					<h1>Metro One</h1>
					<Button>Start metronome</Button>
				</main>
			</UIRootProvider>
		</AppServicesProvider>
	);
};
