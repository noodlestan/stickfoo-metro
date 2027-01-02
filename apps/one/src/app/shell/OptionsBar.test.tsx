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
		expect(findButtonsByAccessibleName(container, 'Edit')).toHaveLength(1);
		expect(document.activeElement).toBe(increaseButton);
	} finally {
		dispose();
	}
});

it('WHEN focus rests on the Edit toggle without activating it THEN pointer leaving keeps the bar and focus', async () => {
	const { container, dispose } = await renderApplication();
	try {
		findButtonsByAccessibleName(container, 'Options')[0]?.click();
		await flushAsync();

		const editButton = findButtonsByAccessibleName(container, 'Edit')[0];
		expect(editButton).toBeDefined();
		editButton?.focus();
		expect(document.activeElement).toBe(editButton);

		dispatchMouseLeave(container);

		expect(container.querySelector('[data-options-bar]')).not.toBeNull();
		expect(document.activeElement).toBe(editButton);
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
