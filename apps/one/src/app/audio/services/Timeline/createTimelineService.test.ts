import { expect, it } from 'vitest';

import { getLoopWindow } from '../../time/getLoopWindow';
import type { FooSong } from '../../types';
import { createSignatureService } from '../Signature';
import { DEFAULT_SONG, createSongService } from '../Song';
import { MISSING_PART_ID, createSongPartsService } from '../SongParts';

import { createTimelineService } from './createTimelineService';

const loop: FooSong['loop'] = {
	on: true,
	start: { measure: 0, beat: 0, frame: 0 },
	end: { measure: 1, beat: 0, frame: 0 },
};

function makeTimelineService(song: FooSong) {
	const songPartsService = createSongPartsService();
	const songService = createSongService({ songPartsService });

	songService.setData(song);

	const signatureService = createSignatureService({ songService });
	const timelineService = createTimelineService({ songService, signatureService });

	return timelineService;
}

function makeSinglePartSong(signature: FooSong['parts'][number]['signature']) {
	return {
		parts: [
			{
				id: 'a',
				name: 'A',
				signature,
			},
		],
		arrangement: [{ part: 'a', repeat: 1 }],
		loop,
	} satisfies FooSong;
}

it('GIVEN a single 4/4 part it builds pre-roll measures before the arrangement at offset 100', () => {
	const timelineService = makeTimelineService(makeSinglePartSong({ num: 4, div: 4 }));

	const timeline = timelineService.createTimelineTrack();
	const preRollMeasures = timeline.measures.filter(measure => measure.index < 0);
	const arrangementMeasure = timeline.measures.find(measure => measure.index === 0 && !measure.end);

	expect(timeline.offset).toBe(4);
	expect(preRollMeasures.map(measure => measure.index)).toEqual([-4, -3, -2, -1]);
	expect(preRollMeasures.map(measure => measure.startBeat)).toEqual([84, 88, 92, 96]);
	expect(arrangementMeasure?.startBeat).toBe(100);
	expect(arrangementMeasure?.beats).toBe(4);
});

it('GIVEN a single 4/8 part it builds pre-roll measures with two-quarter beats', () => {
	const timelineService = makeTimelineService(makeSinglePartSong({ num: 4, div: 8 }));

	const timeline = timelineService.createTimelineTrack();
	const preRollMeasures = timeline.measures.filter(measure => measure.index < 0);
	const arrangementMeasure = timeline.measures.find(measure => measure.index === 0 && !measure.end);
	const postRollMeasure = timeline.measures.find(measure => measure.end);

	expect(preRollMeasures.map(measure => measure.index)).toEqual([-4, -3, -2, -1]);
	expect(preRollMeasures.map(measure => measure.startBeat)).toEqual([92, 94, 96, 98]);
	expect(arrangementMeasure?.startBeat).toBe(100);
	expect(arrangementMeasure?.beats).toBe(2);
	expect(postRollMeasure?.index).toBe(1);
	expect(postRollMeasure?.startBeat).toBe(102);
});

it('GIVEN multiple parts with different denominators it accumulates start beats across signatures', () => {
	const timelineService = makeTimelineService({
		parts: [
			{ id: 'a', name: 'A', signature: { num: 4, div: 4 } },
			{ id: 'b', name: 'B', signature: { num: 4, div: 8 } },
		],
		arrangement: [
			{ part: 'a', repeat: 1 },
			{ part: 'b', repeat: 1 },
		],
		loop,
	});

	const timeline = timelineService.createTimelineTrack();
	const firstMeasure = timeline.measures.find(measure => measure.index === 0 && !measure.end);
	const secondMeasure = timeline.measures.find(measure => measure.index === 1 && !measure.end);

	expect(firstMeasure?.startBeat).toBe(100);
	expect(firstMeasure?.beats).toBe(4);
	expect(secondMeasure?.startBeat).toBe(104);
	expect(secondMeasure?.beats).toBe(2);
});

it('WHEN the arrangement is empty it adds a fallback measure and a post-roll end measure', () => {
	const timelineService = makeTimelineService({
		parts: [],
		arrangement: [],
		loop,
	});

	const timeline = timelineService.createTimelineTrack();
	const fallbackMeasure = timeline.measures.find(measure => measure.index === 0 && !measure.end);
	const postRollMeasure = timeline.measures.find(measure => measure.end);

	expect(fallbackMeasure?.part).toBe(MISSING_PART_ID);
	expect(fallbackMeasure?.startBeat).toBe(100);
	expect(postRollMeasure?.end).toBe(true);
	expect(postRollMeasure?.part).toBe('');
});

it('WHEN getLoopWindow is called for one 4/8 bar it returns the arrangement window excluding pre-roll and post-roll', () => {
	const timelineService = makeTimelineService(makeSinglePartSong({ num: 4, div: 8 }));

	const timeline = timelineService.createTimelineTrack();

	expect(getLoopWindow(timeline)).toEqual({
		startBeat: 100,
		endBeat: 102,
	});
});

it('WHEN getLoopWindow is called for the seeded default song it returns the 4/4 loop window', () => {
	const songPartsService = createSongPartsService();
	const songService = createSongService({ songPartsService });

	songService.setData(DEFAULT_SONG);

	const signatureService = createSignatureService({ songService });
	const seededTimeline = createTimelineService({
		songService,
		signatureService,
	}).createTimelineTrack();
	const rebuiltTimeline = makeTimelineService({
		parts: songService.createArrangementTrack().arrangementEvents.map(event => event.part),
		arrangement: songService.arrangement(),
		loop: songService.loop(),
	}).createTimelineTrack();

	expect(signatureService.createSignatureTrack().signatureEvents).toHaveLength(1);
	expect(getLoopWindow(seededTimeline)).toEqual({
		startBeat: 100,
		endBeat: 104,
	});
	expect(getLoopWindow(rebuiltTimeline)).toEqual({
		startBeat: 100,
		endBeat: 104,
	});
});
