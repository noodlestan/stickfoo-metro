import { expect, it } from 'vitest';

import { getBeatsFromSignature } from './getBeatsFromSignature';

it('FOR signature 4/4 it returns 4 quarter notes', () => {
	const result = getBeatsFromSignature({ num: 4, div: 4 });

	expect(result).toBe(4);
});

it('FOR signature 4/8 it returns 2 quarter notes', () => {
	const result = getBeatsFromSignature({ num: 4, div: 8 });

	expect(result).toBe(2);
});

it('FOR signature 3/8 it returns 1.5 quarter notes', () => {
	const result = getBeatsFromSignature({ num: 3, div: 8 });

	expect(result).toBe(1.5);
});

it('FOR signature 6/8 it returns 3 quarter notes', () => {
	const result = getBeatsFromSignature({ num: 6, div: 8 });

	expect(result).toBe(3);
});

it('WHEN the signature is 4/2 it returns 8 quarter notes', () => {
	const result = getBeatsFromSignature({ num: 4, div: 2 });

	expect(result).toBe(8);
});
