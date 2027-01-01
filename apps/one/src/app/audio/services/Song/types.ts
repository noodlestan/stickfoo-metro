import type { Accessor } from 'solid-js';

import type {
	Arrangement,
	ArrangementTrack,
	FooSignature,
	FooSong,
	TransportLoop,
} from '../../types';
import type { SongPartsService } from '../SongParts/types';

export type SongServiceDependencies = {
	songPartsService: SongPartsService;
};

export type SongService = {
	title: Accessor<string | undefined>;
	arrangement: Accessor<Arrangement[]>;
	loop: Accessor<TransportLoop>;
	createArrangementTrack: Accessor<ArrangementTrack>;
	setData: (song: FooSong) => void;
	setTitle: (title: string | undefined) => void;
	updatePartSignature: (partId: string, signature: FooSignature) => void;
	getPartSignature: (partId: string) => FooSignature;
};
