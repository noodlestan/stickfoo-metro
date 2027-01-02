import { expect, it } from 'vitest';

import type { FooSong, SongPart } from '../../types';
import { createSongPartsService } from '../SongParts';

import { createSongService } from './createSongService';

import { DEFAULT_SONG } from './index';

const partA: SongPart = {
	id: 'a',
	name: 'A',
	signature: { num: 4, div: 4 },
	measures: 1,
};

const partB: SongPart = {
	id: 'b',
	name: 'B',
};

const partC: SongPart = {
	id: 'c',
	name: 'C',
	signature: { num: 4, div: 8 },
	measures: 2,
};

const loop: FooSong['loop'] = {
	on: false,
	start: { measure: 0, beat: 0, frame: 0 },
	end: { measure: 1, beat: 0, frame: 0 },
};

function makeSongService() {
	const songPartsService = createSongPartsService();
	const songService = createSongService({ songPartsService });

	return { songPartsService, songService };
}

it('WHEN setData builds arrangement events it accumulates measures and beats with signature carry-forward', () => {
	const { songService } = makeSongService();

	songService.setData({
		parts: [partA, partB, partC],
		arrangement: [
			{ part: 'a', repeat: 2 },
			{ part: 'b', repeat: 1 },
			{ part: 'c', repeat: 2 },
		],
		loop,
	});

	const { arrangementEvents } = songService.createArrangementTrack();

	expect(arrangementEvents.map(event => event.measure)).toEqual([0, 2, 3]);
	expect(arrangementEvents.map(event => event.measures)).toEqual([2, 1, 4]);
	expect(arrangementEvents.map(event => event.beats)).toEqual([8, 4, 8]);
	expect(arrangementEvents.map(event => event.signature)).toEqual([
		{ num: 4, div: 4 },
		{ num: 4, div: 4 },
		{ num: 4, div: 8 },
	]);
});

it('WHEN updatePartSignature is called it rebuilds the arrangement memo with the new signature', () => {
	const { songService } = makeSongService();

	songService.setData({
		parts: [partA, partB],
		arrangement: [
			{ part: 'a', repeat: 1 },
			{ part: 'b', repeat: 1 },
		],
		loop,
	});

	songService.updatePartSignature('a', { num: 6, div: 8 });

	const { arrangementEvents } = songService.createArrangementTrack();

	expect(arrangementEvents[0]?.signature).toEqual({ num: 6, div: 8 });
	expect(arrangementEvents[0]?.beats).toBe(3);
	expect(arrangementEvents[1]?.signature).toEqual({ num: 6, div: 8 });
	expect(arrangementEvents[1]?.beats).toBe(3);
	expect(arrangementEvents[1]?.measure).toBe(1);
});

it('GIVEN a song service seeded with the default song it exposes the default part, arrangement, and loop', () => {
	const { songPartsService, songService } = makeSongService();

	songService.setData(DEFAULT_SONG);

	expect(songService.arrangement()).toEqual([{ part: 'metro', repeat: 1 }]);
	expect(songService.loop()).toEqual({
		on: true,
		start: { measure: 0, beat: 0, frame: 0 },
		end: { measure: 1, beat: 0, frame: 0 },
	});
	expect(songPartsService.parts()).toEqual([
		{ id: 'metro', name: 'metro', signature: { num: 4, div: 4 } },
	]);

	const { arrangementEvents } = songService.createArrangementTrack();

	expect(arrangementEvents).toHaveLength(1);
	expect(arrangementEvents[0]?.part).toEqual({
		id: 'metro',
		name: 'metro',
		signature: { num: 4, div: 4 },
	});
});

it('WHEN updatePartSignature is called with an unsupported signature it leaves parts unchanged', () => {
	const { songPartsService, songService } = makeSongService();

	songService.setData({
		parts: [partA],
		arrangement: [{ part: 'a', repeat: 1 }],
		loop,
	});

	songService.updatePartSignature('a', { num: 13, div: 4 });
	songService.updatePartSignature('a', { num: 4, div: 3 });

	expect(songPartsService.parts()).toEqual([partA]);
});

it('WHEN updatePartSignature is called with an unknown part it leaves parts unchanged', () => {
	const { songPartsService, songService } = makeSongService();

	songService.setData({
		parts: [partA],
		arrangement: [{ part: 'a', repeat: 1 }],
		loop,
	});

	songService.updatePartSignature('unknown', { num: 6, div: 8 });

	expect(songPartsService.parts()).toEqual([partA]);
	expect(DEFAULT_SONG.loop.on).toBe(true);
});

it('WHEN getPartSignature is called for a signed part THEN it returns the part signature', () => {
	const { songService } = makeSongService();

	songService.setData({
		parts: [partA, partB],
		arrangement: [
			{ part: 'a', repeat: 1 },
			{ part: 'b', repeat: 1 },
		],
		loop,
	});

	expect(songService.getPartSignature('a')).toEqual(partA.signature);
});

it('WHEN getPartSignature is called for an unsigned part THEN it returns the default signature', () => {
	const { songService } = makeSongService();

	songService.setData({
		parts: [partA, partB],
		arrangement: [
			{ part: 'a', repeat: 1 },
			{ part: 'b', repeat: 1 },
		],
		loop,
	});

	expect(songService.getPartSignature('b')).toEqual({ num: 4, div: 4 });
});

it('WHEN getPartSignature is called for an unknown part THEN it returns the default signature', () => {
	const { songService } = makeSongService();

	songService.setData({
		parts: [partA, partB],
		arrangement: [
			{ part: 'a', repeat: 1 },
			{ part: 'b', repeat: 1 },
		],
		loop,
	});

	expect(songService.getPartSignature('unknown')).toEqual({ num: 4, div: 4 });
});
