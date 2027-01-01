import { createRoot } from 'solid-js';

import type { FooSong } from '../../types';
import { DEFAULT_SIG_DIV, DEFAULT_SIG_NUM } from '../Signature/constants';
import { DEFAULT_PART_ID, songPartsService } from '../SongParts';

import { createSongService } from './createSongService';

export { createSongService } from './createSongService';
export type { SongService, SongServiceDependencies } from './types';

export const DEFAULT_SONG: FooSong = {
	parts: [
		{
			id: DEFAULT_PART_ID,
			name: 'metro',
			signature: {
				num: DEFAULT_SIG_NUM,
				div: DEFAULT_SIG_DIV,
			},
		},
	],
	arrangement: [
		{
			part: DEFAULT_PART_ID,
			repeat: 1,
		},
	],
	loop: {
		on: true,
		start: {
			measure: 0,
			beat: 0,
			frame: 0,
		},
		end: {
			measure: 1,
			beat: 0,
			frame: 0,
		},
	},
};

export const songService = createRoot(() => createSongService({ songPartsService }));

songService.setData(DEFAULT_SONG);
