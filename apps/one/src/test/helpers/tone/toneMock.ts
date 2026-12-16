import { vi } from 'vitest';

/** @mocks Tone context and Oscillator for audio proof tests. */
export const contextResumeMock = vi.fn().mockResolvedValue(undefined);
export const oscillatorConstructorMock = vi.fn();
export const oscillatorToDestinationMock = vi.fn();
export const oscillatorStartMock = vi.fn();
export const oscillatorStopMock = vi.fn();

export const context = {
	resume: contextResumeMock,
};

export class Oscillator {
	constructor(frequency: number, type: string) {
		oscillatorConstructorMock(frequency, type);
	}

	toDestination(): this {
		oscillatorToDestinationMock();
		return this;
	}

	start(): this {
		oscillatorStartMock();
		return this;
	}

	stop(time: string): this {
		oscillatorStopMock(time);
		return this;
	}
}
