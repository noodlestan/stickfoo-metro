import { Field, Flex, NumberInput, Select } from '@no-comply/standard-ui';
import { type Component, For } from 'solid-js';

import {
	SUPPORTED_SIG_DIVS,
	SUPPORTED_SIG_NUMS,
	signatureService,
} from '../audio/services/Signature';
import { MAX_BPM, MIN_BPM, tempoService } from '../audio/services/Tempo';

function parseNumber(value: string): number | undefined {
	const parsed = Number(value);
	return value.trim() === '' || !Number.isFinite(parsed) ? undefined : parsed;
}

function handleNumChange(value: string): void {
	const num = parseNumber(value);
	if (num !== undefined && Number.isInteger(num) && SUPPORTED_SIG_NUMS.includes(num)) {
		signatureService.setNum(num);
	}
}

function handleDivChange(value: string): void {
	const div = parseNumber(value);
	if (div !== undefined && SUPPORTED_SIG_DIVS.includes(div)) {
		signatureService.setDiv(div);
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
							value={String(signatureService.num())}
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
							value={String(signatureService.div())}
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
