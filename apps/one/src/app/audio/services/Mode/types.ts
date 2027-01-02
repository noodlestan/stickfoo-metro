import type { Accessor } from 'solid-js';

export type PlaybackMode = 'metro' | 'pattern';

export type ModeService = {
	mode: Accessor<PlaybackMode>;
	setMode: (mode: PlaybackMode) => void;
};
