// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';

import { contextResumeMock } from '../../../../test/helpers/tone/contextResumeMock';

import { createToneService } from './index';

vi.mock('tone', async () => {
	const { contextMock } = await import('../../../../test/helpers/tone/contextMock');

	return { context: contextMock };
});

afterEach(() => {
	vi.clearAllMocks();
});

it('WHEN the service is created it does not unlock the Tone context', () => {
	const toneService = createToneService();

	expect(toneService.isReady()).toBe(false);
	expect(contextResumeMock).not.toHaveBeenCalled();
});

it('WHEN the service starts it unlocks the context once and becomes ready', async () => {
	const toneService = createToneService();

	expect(contextResumeMock).not.toHaveBeenCalled();

	await toneService.start();

	expect(contextResumeMock).toHaveBeenCalledOnce();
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
