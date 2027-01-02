// @vitest-environment jsdom
import { ContextRootProvider, createContextRoot } from '@no-comply/solid-contexts';
import { render } from 'solid-js/web';
import { afterEach, expect, it, vi } from 'vitest';

import { AudioServicesProvider, useAudioServices } from '../../providers/AudioServices';
import { findButtonByAccessibleName } from '../../test/helpers/browser/findButtonByAccessibleName';
import { findLabelledControl } from '../../test/helpers/browser/findLabelledControl';
import { flushAsync } from '../../test/helpers/browser/flushAsync';

import { EditUI } from './EditUI';

vi.mock('tone', async () => {
	const [toneMocks, transportMocks, samplerMocks] = await Promise.all([
		import('../../test/helpers/tone/contextMock'),
		import('../../test/helpers/transport/transportMock'),
		import('../../test/helpers/sampler/ToneSamplerDouble'),
	]);

	return {
		context: toneMocks.contextMock,
		Sampler: samplerMocks.ToneSamplerDouble,
		getDraw: () => transportMocks.drawMock,
		getTransport: () => transportMocks.transportMock,
	};
});

let dispose: (() => void) | undefined;

function CaptureServices(): null {
	useAudioServices();
	return null;
}

afterEach(() => {
	dispose?.();
	dispose = undefined;
	document.body.innerHTML = '';
});

function renderEditUI(): HTMLElement {
	const root = createContextRoot();
	const container = document.createElement('div');

	document.body.append(container);
	dispose = render(
		() => (
			<ContextRootProvider root={root}>
				<AudioServicesProvider>
					<CaptureServices />
					<EditUI />
				</AudioServicesProvider>
			</ContextRootProvider>
		),
		container,
	);

	return container;
}

it('WHEN EditUI mounts THEN the Measure group is expanded by default', async () => {
	const container = renderEditUI();
	await flushAsync();

	try {
		expect(container.querySelector('[data-edit-ui]')).not.toBeNull();
		expect(findLabelledControl<HTMLInputElement>(container, 'Tempo (BPM)')).toBeInstanceOf(
			HTMLInputElement,
		);
		expect(findLabelledControl<HTMLInputElement>(container, 'Beats per measure')).toBeInstanceOf(
			HTMLInputElement,
		);
	} finally {
		dispose?.();
	}
});

it('WHEN the Measure group is collapsed THEN its controls are hidden and expanding shows them again', async () => {
	const container = renderEditUI();
	await flushAsync();

	try {
		findButtonByAccessibleName(container, 'Measure').click();
		await flushAsync();
		expect(container.querySelector('[data-option-group-content]')).toBeNull();

		findButtonByAccessibleName(container, 'Measure').click();
		await flushAsync();
		expect(findLabelledControl<HTMLInputElement>(container, 'Tempo (BPM)')).toBeInstanceOf(
			HTMLInputElement,
		);
	} finally {
		dispose?.();
	}
});

it('WHEN EditUI mounts THEN no deferred groups or grid-editor content render', async () => {
	const container = renderEditUI();
	await flushAsync();

	try {
		for (const absent of [
			'Practice Time',
			'Count loops',
			'Speedup',
			'Slowdown',
			'Mute',
			'Accent',
		]) {
			expect(container.textContent).not.toContain(absent);
		}
	} finally {
		dispose?.();
	}
});
