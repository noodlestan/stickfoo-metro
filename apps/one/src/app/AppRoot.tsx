import { type ParentComponent } from 'solid-js';

import { AppServicesProvider, UIRootProvider } from '../providers';

export const AppRoot: ParentComponent = props => {
	return (
		<AppServicesProvider>
			<UIRootProvider defaultCtxId={{ ctxId: 'metro-one' }}>{props.children}</UIRootProvider>
		</AppServicesProvider>
	);
};
