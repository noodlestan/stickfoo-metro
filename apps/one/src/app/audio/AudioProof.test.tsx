// @vitest-environment jsdom
import { render } from 'solid-js/web';
import { afterEach, expect, it, vi } from 'vitest';

import {
	contextResumeMock,
	oscillatorConstructorMock,
	oscillatorStartMock,
	oscillatorStopMock,
	oscillatorToDestinationMock,
} from '../../test/helpers/tone/toneMock';
import { AudioProof } from './AudioProof';

vi.mock('tone', () => import('../../test/helpers/tone/toneMock'));

afterEach(() => {
	vi.clearAllMocks();
});

it('WHEN Play test tone is pressed it unlocks Tone and starts one short oscillator', async () => {
	const dispose = render(() => <AudioProof />, document.body);

	try {
		const playButton = document.body.querySelector<HTMLButtonElement>('button');

		expect(playButton?.textContent?.trim()).toBe('Play test tone');
		expect(contextResumeMock).not.toHaveBeenCalled();
		expect(oscillatorConstructorMock).not.toHaveBeenCalled();

		playButton?.click();
		await new Promise<void>(resolve => window.setTimeout(resolve, 0));

		expect(contextResumeMock).toHaveBeenCalledOnce();
		expect(oscillatorConstructorMock).toHaveBeenCalledWith(440, 'sine');
		expect(oscillatorToDestinationMock).toHaveBeenCalledOnce();
		expect(oscillatorStartMock).toHaveBeenCalledOnce();
		expect(oscillatorStopMock).toHaveBeenCalledWith('+0.2');
	} finally {
		dispose();
	}
});
