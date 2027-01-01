import type { Accessor } from 'solid-js';

import type { TimelineTrack } from '../../types';
import type { SignatureService } from '../Signature/types';
import type { SongService } from '../Song/types';

export type TimelineServiceDependencies = {
	songService: SongService;
	signatureService: SignatureService;
};

export type TimelineService = {
	createTimelineTrack: Accessor<TimelineTrack>;
};
