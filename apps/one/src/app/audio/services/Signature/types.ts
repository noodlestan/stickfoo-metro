import { type Accessor } from 'solid-js';

export type SignatureValue = {
	num: number;
	div: number;
};

export type SignatureService = {
	num: Accessor<number>;
	div: Accessor<number>;
	setNum: (num: number) => void;
	setDiv: (div: number) => void;
	setSignature: (signature: SignatureValue) => void;
};
