import { createSongPartsService } from './createSongPartsService';

export { createSongPartsService } from './createSongPartsService';
export {
	DEFAULT_PART_ID,
	MISSING_PART,
	MISSING_PART_ID,
	MISSING_PART_NAME,
	PRE_ROLL,
	PRE_ROLL_PART_ID,
	PRE_ROLL_PART_NAME,
} from './constants';
export type { SongPartsService } from './types';

export const songPartsService = createSongPartsService();
