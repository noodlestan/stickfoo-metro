// @vitest-environment jsdom
import { render } from 'solid-js/web';
import { expect, it } from 'vitest';

import App from './app';
import { installDialogMethodsStub } from './test/helpers/browser/installDialogMethodsStub';
import { installMatchMediaStub } from './test/helpers/browser/installMatchMediaStub';

it('WHEN Settings is opened and closed it preserves the Visualization screen', async () => {
	const restoreMatchMedia = installMatchMediaStub();
	const restoreDialogMethods = installDialogMethodsStub();
	const dispose = render(() => <App />, document.body);

	try {
		const visualizationScreens = document.body.querySelectorAll('main[aria-label="Visualization"]');
		const headings = document.body.querySelectorAll('h1');
		const buttons = document.body.querySelectorAll('button');
		const buttonNames = Array.from(buttons, button => button.textContent?.trim() ?? '');
		const settingsTriggers = Array.from(buttons).filter(
			button => button.textContent?.trim() === 'Settings',
		);

		expect(visualizationScreens).toHaveLength(1);
		expect(visualizationScreens[0]?.querySelector('[data-visualization-content]')).not.toBeNull();
		expect(Array.from(headings, heading => heading.textContent)).toEqual(['Metro One']);
		expect(buttonNames).toEqual(['Start metronome', 'Settings']);
		expect(settingsTriggers).toHaveLength(1);
		expect(settingsTriggers[0]?.getAttribute('aria-haspopup')).toBe('dialog');
		expect(settingsTriggers[0]?.getAttribute('aria-expanded')).toBe('false');
		expect(document.body.querySelectorAll('dialog[aria-labelledby]')).toHaveLength(0);

		settingsTriggers[0]?.focus();
		settingsTriggers[0]?.click();

		const settingsDialogs =
			document.body.querySelectorAll<HTMLDialogElement>('dialog[aria-labelledby]');
		expect(settingsDialogs).toHaveLength(1);
		expect(settingsDialogs[0]?.open).toBe(true);
		expect(settingsTriggers[0]?.getAttribute('aria-expanded')).toBe('true');
		const settingsTitle = settingsDialogs[0]?.querySelector('[id]');
		expect(settingsTitle?.textContent?.trim()).toBe('Settings');
		expect(settingsDialogs[0]?.getAttribute('aria-labelledby')).toBe(settingsTitle?.id);
		expect(settingsDialogs[0]?.textContent).toContain('Metronome settings will be available here.');

		const closeButtons = Array.from(settingsDialogs[0]?.querySelectorAll('button') ?? []).filter(
			button => button.textContent?.trim() === 'Close',
		);
		expect(closeButtons).toHaveLength(1);
		closeButtons[0]?.click();
		await new Promise<void>(resolve => window.setTimeout(resolve, 0));

		expect(document.body.querySelectorAll('dialog[aria-labelledby]')).toHaveLength(0);
		expect(settingsTriggers[0]?.getAttribute('aria-expanded')).toBe('false');
		expect(document.activeElement).toBe(settingsTriggers[0]);
		expect(document.body.querySelectorAll('main[aria-label="Visualization"]')).toHaveLength(1);
	} finally {
		dispose();
		restoreDialogMethods();
		restoreMatchMedia();
	}
});
