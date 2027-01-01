import { type Accessor } from 'solid-js';

import type { SignatureTrack } from '../../types';
import type { SongService } from '../Song/types';

export type SignatureValue = {
	num: number;
	div: number;
};

export type SignatureServiceDependencies = {
	songService?: SongService;
};

export type SignatureService = {
	num: Accessor<number>;
	div: Accessor<number>;
	setNum: (num: number) => void;
	setDiv: (div: number) => void;
	setSignature: (signature: SignatureValue) => void;
	createSignatureTrack: Accessor<SignatureTrack>;
};
