import type { Accessor } from 'solid-js';

import type { FooInterval, FooTime, TimelineTrack } from '../../types';
import type { SignatureService } from '../Signature/types';
import type { TempoService } from '../Tempo/types';
import type { TimelineService } from '../Timeline/types';

export type TransportFunction = (currentTime: number, time: FooTime) => void;

export type TransportSchedule = {
	id: number;
	fn: TransportFunction;
	interval: FooInterval;
	next: FooTime;
};

export type TransportServiceDependencies = {
	timelineService: TimelineService;
	signatureService: SignatureService;
	tempoService: TempoService;
};

export type TransportService = {
	isPlaying: Accessor<boolean>;
	time: Accessor<FooTime>;
	loopCount: Accessor<number>;
	isLooping: Accessor<boolean>;
	syncSoundingSignature: () => void;
	soundingTimeline: Accessor<TimelineTrack>;
	start: () => void;
	stop: () => void;
	rewind: () => void;
	goTo: (time: FooTime, interrupt?: boolean) => void;
	setLoopOn: (on: boolean) => void;
	schedule: (fn: TransportFunction, interval: FooInterval) => number;
	unschedule: (id: number) => void;
	onSkip: (fn: (time: FooTime) => void) => VoidFunction;
};
