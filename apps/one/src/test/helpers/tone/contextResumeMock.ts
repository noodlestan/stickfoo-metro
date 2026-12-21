import { vi } from 'vitest';

/** @mocks Tone context resume from `tone` */
export const contextResumeMock = vi.fn().mockResolvedValue(undefined);
