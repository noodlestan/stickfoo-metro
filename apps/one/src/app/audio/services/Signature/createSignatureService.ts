import { createSignal } from 'solid-js';

import {
	DEFAULT_SIG_DIV,
	DEFAULT_SIG_NUM,
	SUPPORTED_SIG_DIVS,
	SUPPORTED_SIG_NUMS,
} from './constants';
import { type SignatureService, type SignatureValue } from './types';

export function createSignatureService(): SignatureService {
	const [num, setNumState] = createSignal(DEFAULT_SIG_NUM);
	const [div, setDivState] = createSignal(DEFAULT_SIG_DIV);

	function setNum(value: number): void {
		const isValid = Number.isInteger(value) && SUPPORTED_SIG_NUMS.includes(value);

		if (!isValid) {
			return;
		}

		setNumState(value);
	}

	function setDiv(value: number): void {
		const isValid = SUPPORTED_SIG_DIVS.includes(value);

		if (!isValid) {
			return;
		}

		setDivState(value);
	}

	function setSignature(signature: SignatureValue): void {
		const { num: signatureNum, div: signatureDiv } = signature;
		const isValidNum = Number.isInteger(signatureNum) && SUPPORTED_SIG_NUMS.includes(signatureNum);
		const isValidDiv = SUPPORTED_SIG_DIVS.includes(signatureDiv);

		if (!isValidNum || !isValidDiv) {
			return;
		}

		setNumState(signatureNum);
		setDivState(signatureDiv);
	}

	return {
		num,
		div,
		setNum,
		setDiv,
		setSignature,
	};
}
