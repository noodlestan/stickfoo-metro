import { Field, Flex, NumberInput, Select } from '@no-comply/standard-ui';
import { type Component, For } from 'solid-js';

import {
	DEFAULT_SIG_DIV,
	DEFAULT_SIG_NUM,
	SUPPORTED_SIG_DIVS,
	SUPPORTED_SIG_NUMS,
	signatureService,
} from '../audio/services/Signature';
import { songService } from '../audio/services/Song';
import { DEFAULT_PART_ID, songPartsService } from '../audio/services/SongParts';
import { MAX_BPM, MIN_BPM, tempoService } from '../audio/services/Tempo';
import { transportService } from '../audio/services/Transport';
import type { FooSignature } from '../audio/types';

function parseNumber(value: string): number | undefined {
	const parsed = Number(value);
	return value.trim() === '' || !Number.isFinite(parsed) ? undefined : parsed;
}

function configuredSignature(): FooSignature {
	return (
		songPartsService.parts().find(part => part.id === DEFAULT_PART_ID)?.signature ?? {
			num: DEFAULT_SIG_NUM,
			div: DEFAULT_SIG_DIV,
		}
	);
}

function updateConfiguredSignature(nextSignature: FooSignature): void {
	songService.updatePartSignature(DEFAULT_PART_ID, nextSignature);

	if (!transportService.isPlaying()) {
		signatureService.setSignature(nextSignature);
	}
}

function handleNumChange(value: string): void {
	const num = parseNumber(value);
	if (num !== undefined && Number.isInteger(num) && SUPPORTED_SIG_NUMS.includes(num)) {
		updateConfiguredSignature({ ...configuredSignature(), num });
	}
}

function handleDivChange(value: string): void {
	const div = parseNumber(value);
	if (div !== undefined && SUPPORTED_SIG_DIVS.includes(div)) {
		updateConfiguredSignature({ ...configuredSignature(), div });
	}
}

export const SettingsForm: Component = () => {
	function handleBpmChange(value: string): void {
		const bpm = parseNumber(value);
		if (bpm !== undefined) {
			tempoService.setBpm(bpm);
		}
	}

	return (
		<Flex direction="column" gap="m">
			<Flex gap="s">
				<Field label="Tempo (BPM)">
					{({ field }) => (
						<NumberInput
							{...field.$input}
							value={String(tempoService.bpm())}
							min={MIN_BPM}
							max={MAX_BPM}
							step={1}
							onValueChange={handleBpmChange}
						/>
					)}
				</Field>
			</Flex>
			<Flex gap="s">
				<Field label="Beats per measure">
					{({ field }) => (
						<NumberInput
							{...field.$input}
							value={String(configuredSignature().num)}
							min={1}
							max={12}
							step={1}
							onValueChange={handleNumChange}
						/>
					)}
				</Field>
			</Flex>
			<Flex gap="s">
				<Field label="Beat unit">
					{({ field }) => (
						<Select
							id={field.$input.id}
							value={String(configuredSignature().div)}
							onValueChange={handleDivChange}
						>
							<For each={SUPPORTED_SIG_DIVS}>
								{div => <option value={String(div)}>{div}</option>}
							</For>
						</Select>
					)}
				</Field>
			</Flex>
		</Flex>
	);
};
