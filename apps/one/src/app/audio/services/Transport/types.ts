import type { Accessor } from 'solid-js';

import type { FooInterval, FooSignature, FooTime, TimelineTrack } from '../../types';
import type { TempoService } from '../Tempo/types';
import type { TimelineService } from '../Timeline/types';

export type TransportFunction = (currentTime: number, time: FooTime) => void;

export type TransportSchedule = {
	id: number;
	fn: TransportFunction;
	interval: FooInterval;
	next: FooTime;
};

export type SoundingSignatureListener = (signature: FooSignature) => void;

export type TransportServiceDependencies = {
	timelineService: TimelineService;
	tempoService: TempoService;
};

export type TransportService = {
	isPlaying: Accessor<boolean>;
	time: Accessor<FooTime>;
	loopCount: Accessor<number>;
	syncSoundingSignature: () => void;
	soundingTimeline: Accessor<TimelineTrack>;
	onSoundingSignature: (listener: SoundingSignatureListener) => () => void;
	start: () => void;
	stop: () => void;
	rewind: () => void;
	setLoopOn: (on: boolean) => void;
	schedule: (fn: TransportFunction, interval: FooInterval) => number;
	unschedule: (id: number) => void;
};
