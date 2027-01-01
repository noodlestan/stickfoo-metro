import { createSignal } from 'solid-js';

import type { SongPart } from '../../types';

import { MISSING_PART } from './constants';
import type { SongPartsService } from './types';

export function createSongPartsService(): SongPartsService {
	const [parts, setPartsState] = createSignal<SongPart[]>([]);

	function setParts(nextParts: SongPart[]): void {
		setPartsState(nextParts);
	}

	function getPart(id: string): SongPart {
		const part = parts().find(currentPart => currentPart.id === id);

		return part || MISSING_PART;
	}

	return {
		parts,
		setParts,
		getPart,
	};
}
