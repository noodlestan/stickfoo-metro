import {
	ActiveContextsProvider,
	ContextVariantsProvider,
	ExposeProvider,
	FocusTargetsProvider,
	NavigationProvider,
	SettingsProvider,
	ShortcutsProvider,
	createActiveContextsService,
	createExposesService,
	createFocusTargetsService,
	createNavigationService,
	createSettingsService,
	createShortcutsService,
} from '@no-comply/solid-contexts';
import { useLocation } from '@solidjs/router';
import { type ParentComponent, onCleanup } from 'solid-js';

import { AppServicesContext, createAppServices } from './private';

export const AppServicesProvider: ParentComponent = props => {
	const location = useLocation();
	const navigation = createNavigationService({
		current: () => location.pathname,
	});
	const settings = createSettingsService();
	const appServices = createAppServices();
	const focus = createFocusTargetsService();
	const contexts = createActiveContextsService();
	const shortcuts = createShortcutsService(contexts);
	const exposeService = createExposesService({ expose: true });

	onCleanup(() => {
		focus.dispose();
		shortcuts.dispose();
		contexts.dispose();
	});

	return (
		<NavigationProvider service={navigation}>
			<SettingsProvider service={settings}>
				<AppServicesContext.Provider value={appServices}>
					<FocusTargetsProvider service={focus}>
						<ActiveContextsProvider service={contexts}>
							<ShortcutsProvider service={shortcuts}>
								<ContextVariantsProvider>
									<ExposeProvider service={exposeService}>{props.children}</ExposeProvider>
								</ContextVariantsProvider>
							</ShortcutsProvider>
						</ActiveContextsProvider>
					</FocusTargetsProvider>
				</AppServicesContext.Provider>
			</SettingsProvider>
		</NavigationProvider>
	);
};
