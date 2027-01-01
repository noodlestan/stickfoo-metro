export type FooInterval = 'measure' | 'beat' | 'eighth' | 'sixteenth' | 'frame';

export type FooTime = {
	measure: number;
	beat: number;
	frame: number;
};

export type FooSignature = {
	num: number;
	div: number;
};

export type SongPart = {
	id: string;
	name: string;
	signature?: FooSignature;
	measures?: number;
};

export type Arrangement = {
	part: string;
	repeat: number;
};

export type TransportLoop = {
	on: boolean;
	start?: FooTime;
	end?: FooTime;
};

export type FooSong = {
	title?: string;
	parts: SongPart[];
	arrangement: Arrangement[];
	loop: TransportLoop;
};

export type FooMeasure = {
	index: number;
	end?: boolean;
	part: string;
	signature: FooSignature;
	beats: number;
	startBeat: number;
	partIndex: number;
	arrangementIndex: number;
	repeat: number;
};

export type ArrangementTrackEvent = {
	index: number;
	measure: number;
	arrangement: Arrangement;
	part: SongPart;
	measures: number;
	beats: number;
	signature: FooSignature;
};

export type ArrangementTrack = {
	arrangementEvents: ArrangementTrackEvent[];
};

export type TimelineTrack = {
	measures: FooMeasure[];
	offset: number;
};

export type SignatureTrackEvent = {
	measure: number;
	part?: string;
	signature: FooSignature;
	measures: number;
	beats: number;
};

export type SignatureTrack = {
	signatureEvents: SignatureTrackEvent[];
};
