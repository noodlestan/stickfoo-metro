import { createSignal } from 'solid-js';
import { expect, it } from 'vitest';

import type { FooTime, TimelineTrack } from '../../types';
import { createSignatureService } from '../Signature';
import { DEFAULT_SONG, createSongService } from '../Song';
import { createSongPartsService } from '../SongParts';
import { createTimelineService } from '../Timeline';
import type { TransportService } from '../Transport/types';

import { createCurrentMeasureService } from './createCurrentMeasureService';

function makeCurrentMeasureService() {
	const songPartsService = createSongPartsService();
	const songService = createSongService({ songPartsService });

	songService.setData(DEFAULT_SONG);

	const signatureService = createSignatureService({ songService });
	const timelineService = createTimelineService({ songService, signatureService });

	const [time, setTime] = createSignal<FooTime>({ measure: 0, beat: 0, frame: 0 });
	const [loopCount, setLoopCount] = createSignal(0);
	const [soundingTimeline] = createSignal<TimelineTrack>(timelineService.createTimelineTrack());
	const transportService: Pick<TransportService, 'time' | 'loopCount' | 'soundingTimeline'> = {
		time,
		loopCount,
		soundingTimeline,
	};
	const service = createCurrentMeasureService({ transportService });

	return { service, setTime, setLoopCount, songService, timelineService };
}

it('GIVEN transport at measure 0 WHEN time is read THEN currentMeasure and its index track the arrangement measure', () => {
	const { service, setTime } = makeCurrentMeasureService();

	setTime({ measure: 0, beat: 0, frame: 0 });

	expect(service.currentMeasure()?.index).toBe(0);
	expect(service.currentMeasure()?.signature).toEqual({ num: 4, div: 4 });
	expect(service.currentMeasureIndex()).toBe(0);
	expect(service.isPreRoll()).toBe(false);
	expect(service.isPostRoll()).toBe(false);
});

it('GIVEN a negative transport measure WHEN time is read THEN a pre-roll measure is returned', () => {
	const { service, setTime } = makeCurrentMeasureService();

	setTime({ measure: -1, beat: 0, frame: 0 });

	expect(service.currentMeasure()?.index).toBe(-1);
	expect(service.currentMeasureIndex()).toBe(-1);
	expect(service.isPreRoll()).toBe(true);
	expect(service.isPostRoll()).toBe(false);
});

it('GIVEN the default timeline WHEN preRollCount is read THEN it is the timeline offset of 4', () => {
	const { service } = makeCurrentMeasureService();

	expect(service.preRollCount()).toBe(4);
});

it('GIVEN transport at the end measure WHEN isPostRoll is read THEN it is true only there', () => {
	const { service, setTime } = makeCurrentMeasureService();

	setTime({ measure: 0, beat: 0, frame: 0 });
	expect(service.isPostRoll()).toBe(false);

	setTime({ measure: -1, beat: 0, frame: 0 });
	expect(service.isPostRoll()).toBe(false);

	setTime({ measure: 1, beat: 0, frame: 0 });

	expect(service.currentMeasure()?.end).toBe(true);
	expect(service.isPostRoll()).toBe(true);
});

it('GIVEN a transport measure beyond the timeline WHEN currentMeasureIndex is read THEN it is -1', () => {
	const { service, setTime } = makeCurrentMeasureService();

	setTime({ measure: 99, beat: 0, frame: 0 });

	expect(service.currentMeasure()).toBeUndefined();
	expect(service.currentMeasureIndex()).toBe(-1);
});

it('WHEN the transport loopCount signal changes THEN loopCount delegates to it', () => {
	const { service, setLoopCount } = makeCurrentMeasureService();

	expect(service.loopCount()).toBe(0);

	setLoopCount(2);
	expect(service.loopCount()).toBe(2);

	setLoopCount(3);
	expect(service.loopCount()).toBe(3);
});

it('GIVEN a configured signature edit WHEN the sounding snapshot is held THEN currentMeasure and preRollCount still read the sounding snapshot', () => {
	const { service, setTime, songService, timelineService } = makeCurrentMeasureService();

	setTime({ measure: 0, beat: 0, frame: 0 });

	songService.updatePartSignature('metro', { num: 3, div: 4 });

	const liveMeasure = timelineService
		.createTimelineTrack()
		.measures.find(measure => measure.index === 0 && !measure.end);

	expect(liveMeasure?.signature).toEqual({ num: 3, div: 4 });
	expect(service.currentMeasure()?.signature).toEqual({ num: 4, div: 4 });
	expect(service.preRollCount()).toBe(4);
});
