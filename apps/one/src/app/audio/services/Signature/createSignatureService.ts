import { createMemo, createSignal } from 'solid-js';

import type { ArrangementTrackEvent, SignatureTrack, SignatureTrackEvent } from '../../types';

import {
	DEFAULT_SIGNATURE_EVENTS,
	DEFAULT_SIG_DIV,
	DEFAULT_SIG_NUM,
	SUPPORTED_SIG_DIVS,
	SUPPORTED_SIG_NUMS,
} from './constants';
import {
	type SignatureService,
	type SignatureServiceDependencies,
	type SignatureValue,
} from './types';

export function createSignatureService(
	dependencies: SignatureServiceDependencies = {},
): SignatureService {
	const { songService } = dependencies;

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

	const createSignatureTrack = createMemo((): SignatureTrack => {
		if (!songService) {
			return { signatureEvents: DEFAULT_SIGNATURE_EVENTS };
		}

		const { arrangementEvents } = songService.createArrangementTrack();
		const items = arrangementEvents.reduce(
			(acc: SignatureTrackEvent[], arrangementEvent: ArrangementTrackEvent) => {
				const { part, measure, beats, measures } = arrangementEvent;

				if (!part.signature) {
					return acc;
				}

				acc.push({
					measure,
					part: part.id,
					signature: part.signature,
					beats,
					measures,
				});

				return acc;
			},
			[] as SignatureTrackEvent[],
		);

		const signatureEvents = items.length ? items : DEFAULT_SIGNATURE_EVENTS;

		return { signatureEvents };
	});

	return {
		num,
		div,
		setNum,
		setDiv,
		setSignature,
		createSignatureTrack,
	};
}
