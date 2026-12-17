import { expect, it } from 'vitest';

import { createTempoService, DEFAULT_BPM, MAX_BPM, MIN_BPM } from './index';

it('WHEN the service is created it exposes the default BPM', () => {
	const tempoService = createTempoService();

	expect(tempoService.bpm()).toBe(DEFAULT_BPM);
});

it('WHEN BPM is updated it exposes the new value', () => {
	const tempoService = createTempoService();

	tempoService.setBpm(123);

	expect(tempoService.bpm()).toBe(123);
});

it('GIVEN the minimum BPM value it preserves the lower bound', () => {
	const tempoService = createTempoService();

	tempoService.setBpm(MIN_BPM);

	expect(tempoService.bpm()).toBe(MIN_BPM);
});

it('GIVEN a BPM below the minimum it clamps to the lower bound', () => {
	const tempoService = createTempoService();

	tempoService.setBpm(MIN_BPM - 1);

	expect(tempoService.bpm()).toBe(MIN_BPM);
});

it('GIVEN the maximum BPM value it preserves the upper bound', () => {
	const tempoService = createTempoService();

	tempoService.setBpm(MAX_BPM);

	expect(tempoService.bpm()).toBe(MAX_BPM);
});

it('GIVEN a BPM above the maximum it clamps to the upper bound', () => {
	const tempoService = createTempoService();

	tempoService.setBpm(MAX_BPM + 1);

	expect(tempoService.bpm()).toBe(MAX_BPM);
});

it('WHEN BPM includes more than two decimal places it rounds to two places', () => {
	const tempoService = createTempoService();

	tempoService.setBpm(123.456);

	expect(tempoService.bpm()).toBe(123.46);
});
