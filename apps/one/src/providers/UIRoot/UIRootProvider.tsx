import {
	ContextRootProvider,
	ModeContextProvider,
	SurfaceContextProvider,
	ThemeContextProvider,
	createModeContext,
	createContextRoot,
	createSurfaceContext,
	createThemeContext,
	useSettings,
	useSystemContext,
} from '@no-comply/solid-contexts';
import { DebugStyles } from '@no-comply/solid-dev-tools';
import {
	STANDARD_UI_SETTINGS,
	STANDARD_UI_SETTINGS_GROUPS,
	ThemeStandard,
} from '@no-comply/standard-ui';
import { type ParentComponent } from 'solid-js';

import { ContextEffects } from './private';
import type { UIRootProviderProps } from './types';

export const UIRootProvider: ParentComponent<UIRootProviderProps> = props => {
	const { colorScheme } = useSystemContext();
	const { addSettings, addGroups } = useSettings();
	const theme = () => 'standard';
	const modeContext = createModeContext(colorScheme);
	const themeContext = createThemeContext(theme);
	const surfaceContext = createSurfaceContext(() => 'stage');
	const root = createContextRoot();

	addSettings(STANDARD_UI_SETTINGS);
	addGroups(STANDARD_UI_SETTINGS_GROUPS);

	return (
		<>
			<ThemeStandard />
			<DebugStyles />
			<ContextRootProvider root={root}>
				<ModeContextProvider context={modeContext}>
					<ThemeContextProvider context={themeContext}>
						<SurfaceContextProvider context={surfaceContext}>
							<ContextEffects />
							{props.children}
						</SurfaceContextProvider>
					</ThemeContextProvider>
				</ModeContextProvider>
			</ContextRootProvider>
		</>
	);
};
