import type { Accessor } from 'solid-js';

import type { SongPart } from '../../types';

export type SongPartsService = {
	parts: Accessor<SongPart[]>;
	setParts: (parts: SongPart[]) => void;
	getPart: (id: string) => SongPart;
};
