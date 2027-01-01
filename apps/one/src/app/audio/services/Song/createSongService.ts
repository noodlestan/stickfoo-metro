import { createMemo, createSignal } from 'solid-js';

import type {
	Arrangement,
	ArrangementTrack,
	ArrangementTrackEvent,
	FooSignature,
	FooSong,
	TransportLoop,
} from '../../types';
import { DEFAULT_SIGNATURE, SUPPORTED_SIG_DIVS, SUPPORTED_SIG_NUMS } from '../Signature/constants';

import { makeArrangementTrackEvent } from './private/makeArrangementTrackEvent';
import type { SongService, SongServiceDependencies } from './types';

export function createSongService(dependencies: SongServiceDependencies): SongService {
	const { songPartsService } = dependencies;

	const [title, setTitle] = createSignal<string | undefined>(undefined);
	const [arrangement, setArrangement] = createSignal<Arrangement[]>([]);
	const [loop, setLoop] = createSignal<TransportLoop>({
		on: false,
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
	});

	function setData(song: FooSong): void {
		const { title: songTitle, parts, arrangement: songArrangement, loop: songLoop } = song;

		setTitle(songTitle);
		setArrangement(songArrangement);
		songPartsService.setParts(parts);
		setLoop(songLoop);
	}

	function updatePartSignature(partId: string, signature: FooSignature): void {
		const isValidNum =
			Number.isInteger(signature.num) && SUPPORTED_SIG_NUMS.includes(signature.num);
		const isValidDiv = SUPPORTED_SIG_DIVS.includes(signature.div);

		if (!isValidNum || !isValidDiv) {
			return;
		}

		const parts = songPartsService.parts();
		const part = parts.find(currentPart => currentPart.id === partId);

		if (!part) {
			return;
		}

		const nextParts = parts.map(currentPart =>
			currentPart.id === partId ? { ...currentPart, signature } : currentPart,
		);

		songPartsService.setParts(nextParts);
	}

	function getPartSignature(partId: string): FooSignature {
		return songPartsService.getPart(partId).signature ?? DEFAULT_SIGNATURE;
	}

	const createArrangementTrack = createMemo((): ArrangementTrack => {
		const arrangements = arrangement();
		const arrangementEvents: ArrangementTrackEvent[] = arrangements.reduce(
			(acc, currentArrangement, index) => {
				acc.push(
					makeArrangementTrackEvent(
						index,
						songPartsService.getPart,
						currentArrangement,
						acc[index - 1],
					),
				);

				return acc;
			},
			[] as ArrangementTrackEvent[],
		);

		return { arrangementEvents };
	});

	return {
		title,
		arrangement,
		loop,
		createArrangementTrack,
		setData,
		setTitle,
		updatePartSignature,
		getPartSignature,
	};
}
