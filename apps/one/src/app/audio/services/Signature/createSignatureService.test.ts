import { expect, it } from 'vitest';

import { createSongService } from '../Song';
import { createSongPartsService } from '../SongParts';

import {
	DEFAULT_SIGNATURE_EVENTS,
	DEFAULT_SIG_DIV,
	DEFAULT_SIG_NUM,
	SUPPORTED_SIG_DIVS,
	SUPPORTED_SIG_NUMS,
	createSignatureService,
} from './index';

it('WHEN the service is created it exposes the default signature', () => {
	const signatureService = createSignatureService();

	expect(signatureService.num()).toBe(DEFAULT_SIG_NUM);
	expect(signatureService.div()).toBe(DEFAULT_SIG_DIV);
});

it.each(SUPPORTED_SIG_NUMS)('GIVEN supported numerator %i it accepts the value', num => {
	const signatureService = createSignatureService();

	signatureService.setNum(num);

	expect(signatureService.num()).toBe(num);
});

it.each(SUPPORTED_SIG_DIVS)('GIVEN supported denominator %i it accepts the value', div => {
	const signatureService = createSignatureService();

	signatureService.setDiv(div);

	expect(signatureService.div()).toBe(div);
});

it('WHEN a signature is updated it exposes both new values', () => {
	const signatureService = createSignatureService();

	signatureService.setSignature({ num: 7, div: 8 });

	expect(signatureService.num()).toBe(7);
	expect(signatureService.div()).toBe(8);
});

it('WHEN an individual numerator update is invalid it preserves the signature', () => {
	const signatureService = createSignatureService();
	signatureService.setSignature({ num: 7, div: 8 });

	signatureService.setNum(13);

	expect(signatureService.num()).toBe(7);
	expect(signatureService.div()).toBe(8);
});

it.each([0, 13, 1.5])(
	'GIVEN invalid numerator %i it rejects the combined update atomically',
	num => {
		const signatureService = createSignatureService();
		signatureService.setSignature({ num: 7, div: 8 });

		signatureService.setSignature({ num, div: 4 });

		expect(signatureService.num()).toBe(7);
		expect(signatureService.div()).toBe(8);
	},
);

it('WHEN an individual denominator update is invalid it preserves the signature', () => {
	const signatureService = createSignatureService();
	signatureService.setSignature({ num: 7, div: 8 });

	signatureService.setDiv(3);

	expect(signatureService.num()).toBe(7);
	expect(signatureService.div()).toBe(8);
});

it.each([1, 3, 32])(
	'GIVEN unsupported denominator %i it rejects the combined update atomically',
	div => {
		const signatureService = createSignatureService();
		signatureService.setSignature({ num: 7, div: 8 });

		signatureService.setSignature({ num: 3, div });

		expect(signatureService.num()).toBe(7);
		expect(signatureService.div()).toBe(8);
	},
);

it('WHEN no song service dependency is passed it returns the default signature events', () => {
	const signatureService = createSignatureService();

	expect(signatureService.createSignatureTrack()).toEqual({
		signatureEvents: DEFAULT_SIGNATURE_EVENTS,
	});
});

it('WHEN the arrangement is empty it falls back to the default signature events', () => {
	const songPartsService = createSongPartsService();
	const songService = createSongService({ songPartsService });

	songService.setData({
		parts: [],
		arrangement: [],
		loop: { on: false },
	});

	const signatureService = createSignatureService({ songService });

	expect(signatureService.createSignatureTrack()).toEqual({
		signatureEvents: DEFAULT_SIGNATURE_EVENTS,
	});
});

it('WHEN deriving the signature track it skips parts without a signature', () => {
	const songPartsService = createSongPartsService();
	const songService = createSongService({ songPartsService });

	songService.setData({
		parts: [
			{ id: 'a', name: 'A' },
			{ id: 'b', name: 'B', signature: { num: 4, div: 8 } },
		],
		arrangement: [
			{ part: 'a', repeat: 1 },
			{ part: 'b', repeat: 1 },
		],
		loop: { on: false },
	});

	const signatureService = createSignatureService({ songService });

	expect(signatureService.createSignatureTrack()).toEqual({
		signatureEvents: [
			{
				measure: 1,
				part: 'b',
				signature: { num: 4, div: 8 },
				beats: 2,
				measures: 1,
			},
		],
	});
});

it('WHEN one service instance changes it leaves another instance unchanged', () => {
	const firstSignatureService = createSignatureService();
	const secondSignatureService = createSignatureService();

	firstSignatureService.setSignature({ num: 7, div: 8 });

	expect(firstSignatureService.num()).toBe(7);
	expect(firstSignatureService.div()).toBe(8);
	expect(secondSignatureService.num()).toBe(DEFAULT_SIG_NUM);
	expect(secondSignatureService.div()).toBe(DEFAULT_SIG_DIV);
});
