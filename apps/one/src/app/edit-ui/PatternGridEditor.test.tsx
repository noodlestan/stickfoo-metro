// @vitest-environment jsdom
import { ContextRootProvider, createContextRoot } from '@no-comply/solid-contexts';
import { render } from 'solid-js/web';
import { afterEach, expect, it, vi } from 'vitest';

import {
	type AudioServices,
	AudioServicesProvider,
	useAudioServices,
} from '../../providers/AudioServices';
import { findButtonByAccessibleName } from '../../test/helpers/browser/findButtonByAccessibleName';
import { flushAsync } from '../../test/helpers/browser/flushAsync';
import { DEFAULT_PART_ID } from '../audio/services/SongParts';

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
let capturedServices: AudioServices | undefined;

function CaptureServices(): null {
	capturedServices = useAudioServices();
	return null;
}

afterEach(() => {
	dispose?.();
	dispose = undefined;
	capturedServices = undefined;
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

it('WHEN mode is Metro THEN the Pattern grid editor does not render', async () => {
	const container = renderEditUI();
	await flushAsync();

	try {
		expect(container.querySelector('[data-edit-ui]')).not.toBeNull();
		expect(container.querySelector('[data-pattern-grid-editor]')).toBeNull();
	} finally {
		dispose?.();
	}
});

it('WHEN mode is Pattern THEN two fixed lanes render with steps from the sounding signature and cells toggle', async () => {
	const container = renderEditUI();
	await flushAsync();

	try {
		capturedServices?.modeService.setMode('pattern');
		await flushAsync();

		const grid = container.querySelector<HTMLElement>('[data-pattern-grid-editor]');

		expect(grid).not.toBeNull();
		expect(
			Array.from(grid?.querySelectorAll('[data-pattern-lane]') ?? [], lane =>
				lane.getAttribute('data-pattern-lane'),
			),
		).toEqual(['click', 'wood']);
		expect(grid?.querySelectorAll('[data-lane="click"]')).toHaveLength(16);
		expect(grid?.querySelectorAll('[data-lane="wood"]')).toHaveLength(16);

		const cell = findButtonByAccessibleName(grid as HTMLElement, 'Click step 1');
		expect(cell.getAttribute('aria-pressed')).toBe('false');

		cell.click();
		await flushAsync();

		expect(cell.getAttribute('aria-pressed')).toBe('true');
	} finally {
		dispose?.();
	}
});

it('WHEN the sounding signature shrinks and grows again THEN out-of-range cells are retained', async () => {
	const container = renderEditUI();
	await flushAsync();

	try {
		capturedServices?.modeService.setMode('pattern');
		await flushAsync();

		const grid = () => container.querySelector<HTMLElement>('[data-pattern-grid-editor]');
		findButtonByAccessibleName(grid() as HTMLElement, 'Click step 13').click();
		await flushAsync();

		capturedServices?.songService.updatePartSignature(DEFAULT_PART_ID, { num: 3, div: 4 });
		capturedServices?.transportService.syncSoundingSignature();
		await flushAsync();

		expect(grid()?.querySelectorAll('[data-lane="click"]')).toHaveLength(12);
		expect(grid()?.querySelector('[aria-label="Click step 13"]')).toBeNull();

		capturedServices?.songService.updatePartSignature(DEFAULT_PART_ID, { num: 4, div: 4 });
		capturedServices?.transportService.syncSoundingSignature();
		await flushAsync();

		expect(grid()?.querySelectorAll('[data-lane="click"]')).toHaveLength(16);
		expect(
			findButtonByAccessibleName(grid() as HTMLElement, 'Click step 13').getAttribute(
				'aria-pressed',
			),
		).toBe('true');
	} finally {
		dispose?.();
	}
});
