import type { SongPart } from '../../types';

export const MISSING_PART_ID = 'MISSING_PART';
export const MISSING_PART_NAME = '<missing part>';

export const MISSING_PART: SongPart = {
	id: MISSING_PART_ID,
	name: MISSING_PART_NAME,
};

export const PRE_ROLL_PART_ID = 'PRE_ROLL';
export const PRE_ROLL_PART_NAME = 'pre-roll';

export const PRE_ROLL: SongPart = {
	id: PRE_ROLL_PART_ID,
	name: PRE_ROLL_PART_NAME,
};

export const DEFAULT_PART_ID = 'metro';
