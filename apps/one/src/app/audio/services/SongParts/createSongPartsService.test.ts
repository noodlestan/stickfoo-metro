import { expect, it } from 'vitest';

import type { SongPart } from '../../types';

import { MISSING_PART, createSongPartsService } from './index';

const partA: SongPart = {
	id: 'a',
	name: 'A',
};

it('WHEN getPart is called with a known id it returns the matching part', () => {
	const songPartsService = createSongPartsService();

	songPartsService.setParts([partA]);

	expect(songPartsService.getPart('a')).toBe(partA);
});

it('WHEN getPart is called with an unknown id it falls back to the missing part', () => {
	const songPartsService = createSongPartsService();

	songPartsService.setParts([partA]);

	expect(songPartsService.getPart('unknown')).toBe(MISSING_PART);
});

it('WHEN parts are set on one instance it leaves another instance unchanged', () => {
	const firstSongPartsService = createSongPartsService();
	const secondSongPartsService = createSongPartsService();

	firstSongPartsService.setParts([partA]);

	expect(firstSongPartsService.parts()).toEqual([partA]);
	expect(secondSongPartsService.parts()).toEqual([]);
	expect(secondSongPartsService.getPart('a')).toBe(MISSING_PART);
});
