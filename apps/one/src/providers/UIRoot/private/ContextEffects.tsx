import {
	createContextDataEffect,
	createContextVarsEffect,
	useMode,
	useSurface,
	useTheme,
} from '@no-comply/solid-contexts';
import { type Component } from 'solid-js';

export const ContextEffects: Component = () => {
	const theme = useTheme();
	const mode = useMode();
	const surface = useSurface();

	if (typeof document !== 'undefined') {
		createContextDataEffect(() => [theme, mode], document.documentElement);
		createContextVarsEffect(() => [theme, mode], document.documentElement);
		createContextDataEffect(() => [surface], document.body);
		createContextVarsEffect(() => [surface], document.body);
	}

	return <></>;
};
