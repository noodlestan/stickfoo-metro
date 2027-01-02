import { type ParentComponent } from 'solid-js';

import { AppServicesProvider, AudioServicesProvider, UIRootProvider } from '../providers';

export const AppRoot: ParentComponent = props => {
	return (
		<AudioServicesProvider>
			<AppServicesProvider>
				<UIRootProvider defaultCtxId={{ ctxId: 'metro-one' }}>{props.children}</UIRootProvider>
			</AppServicesProvider>
		</AudioServicesProvider>
	);
};
