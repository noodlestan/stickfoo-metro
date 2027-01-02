// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';

import { findButtonsByAccessibleName } from '../../test/helpers/browser/findButtonByAccessibleName';
import { flushAsync } from '../../test/helpers/browser/flushAsync';
import { renderApplication } from '../../test/helpers/browser/renderApplication';

vi.mock('tone', async () => {
	const [samplerMocks, toneMocks, transportMocks] = await Promise.all([
		import('../../test/helpers/sampler/ToneSamplerDouble'),
		import('../../test/helpers/tone/contextMock'),
		import('../../test/helpers/transport/transportMock'),
	]);

	return {
		context: toneMocks.contextMock,
		Sampler: samplerMocks.ToneSamplerDouble,
		getDraw: () => transportMocks.drawMock,
		getTransport: () => transportMocks.transportMock,
	};
});

function dispatchMouseLeave(container: HTMLElement): void {
	const wrapper = container.querySelector<HTMLElement>('[data-shell-options]');

	if (wrapper === null) {
		throw new Error('Expected the options wrapper to be rendered.');
	}

	wrapper.dispatchEvent(new MouseEvent('mouseleave'));
}

it('WHEN Settings is open THEN pointer leaving the options wrapper keeps the bar, trigger, and focus', async () => {
	const { container, dispose } = await renderApplication();

	try {
		findButtonsByAccessibleName(container, 'Options')[0]?.click();
		await flushAsync();

		const settingsTrigger = findButtonsByAccessibleName(container, 'Settings')[0];

		expect(settingsTrigger).toBeDefined();
		settingsTrigger?.focus();
		settingsTrigger?.click();
		await flushAsync();

		const dialog = container.querySelector<HTMLDialogElement>('dialog[aria-labelledby]');

		expect(dialog?.open).toBe(true);

		const closeButton = findButtonsByAccessibleName(container, 'Close')[0];

		expect(closeButton).toBeDefined();
		closeButton?.focus();
		expect(document.activeElement).toBe(closeButton);

		dispatchMouseLeave(container);

		expect(container.querySelector('[data-options-bar]')).not.toBeNull();
		expect(findButtonsByAccessibleName(container, 'Settings')).toHaveLength(1);
		expect(container.querySelector<HTMLDialogElement>('dialog[aria-labelledby]')?.open).toBe(true);
		expect(document.activeElement).toBe(closeButton);

		closeButton?.click();
		await flushAsync();

		expect(container.querySelector('dialog[aria-labelledby]')).toBeNull();
		expect(document.activeElement).toBe(settingsTrigger);
	} finally {
		dispose();
	}
});

it('WHEN a control inside the options bar holds focus THEN pointer leaving the wrapper keeps the bar and focus', async () => {
	const { container, dispose } = await renderApplication();

	try {
		findButtonsByAccessibleName(container, 'Options')[0]?.click();
		await flushAsync();

		const increaseButton = findButtonsByAccessibleName(container, 'Increase tempo')[0];

		expect(increaseButton).toBeDefined();
		increaseButton?.focus();
		expect(document.activeElement).toBe(increaseButton);

		dispatchMouseLeave(container);

		expect(container.querySelector('[data-options-bar]')).not.toBeNull();
		expect(findButtonsByAccessibleName(container, 'Settings')).toHaveLength(1);
		expect(document.activeElement).toBe(increaseButton);
	} finally {
		dispose();
	}
});

it('WHEN the bar is unpinned and unfocused THEN pointer leaving the options wrapper hides it', async () => {
	const { container, dispose } = await renderApplication();

	try {
		const optionsToggle = findButtonsByAccessibleName(container, 'Options')[0];

		optionsToggle?.focus();
		optionsToggle?.click();
		await flushAsync();

		expect(container.querySelector('[data-options-bar]')).not.toBeNull();

		dispatchMouseLeave(container);

		expect(container.querySelector('[data-options-bar]')).toBeNull();
		expect(optionsToggle?.getAttribute('aria-expanded')).toBe('false');
		expect(document.activeElement).toBe(optionsToggle);
	} finally {
		dispose();
	}
});
