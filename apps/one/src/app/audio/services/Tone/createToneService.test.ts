// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { contextResumeMock } from '../../../../test/helpers/tone/contextResumeMock';
import { transportMock } from '../../../../test/helpers/transport/transportMock';

import { createToneService } from './index';

vi.mock('tone', async () => {
	const [toneMocks, transportMocks] = await Promise.all([
		import('../../../../test/helpers/tone/contextMock'),
		import('../../../../test/helpers/transport/transportMock'),
	]);

	return {
		context: toneMocks.contextMock,
		getDraw: () => transportMocks.drawMock,
		getTransport: () => transportMocks.transportMock,
	};
});

beforeEach(() => {
	transportMock.timeSignature = 4;
});

afterEach(() => {
	vi.clearAllMocks();
	transportMock.timeSignature = 4;
});

it('WHEN the service is created it does not unlock the Tone context', () => {
	const toneService = createToneService();

	expect(toneService.isReady()).toBe(false);
	expect(contextResumeMock).not.toHaveBeenCalled();
});

it('WHEN the service starts it unlocks the context once, sets timeSignature to 1, and becomes ready', async () => {
	const toneService = createToneService();

	expect(contextResumeMock).not.toHaveBeenCalled();

	await toneService.start();

	expect(contextResumeMock).toHaveBeenCalledOnce();
	expect(transportMock.timeSignature).toBe(1);
	expect(toneService.isReady()).toBe(true);

	await toneService.start();

	expect(contextResumeMock).toHaveBeenCalledOnce();
});

it('WHEN startup is requested concurrently it resumes the context only once', async () => {
	const toneService = createToneService();

	const startPromises = [toneService.start(), toneService.start()];
	await Promise.all(startPromises);

	expect(contextResumeMock).toHaveBeenCalledOnce();
	expect(toneService.isReady()).toBe(true);
});

it('WHEN context resume rejects it does not mark the service ready or set the time signature', async () => {
	contextResumeMock.mockRejectedValueOnce(new Error('startup failed'));
	const toneService = createToneService();

	await expect(toneService.start()).rejects.toThrow('startup failed');

	expect(toneService.isReady()).toBe(false);
	expect(transportMock.timeSignature).toBe(4);
});
