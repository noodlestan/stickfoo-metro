import { Field, NumberInput } from '@no-comply/standard-ui';
import { type Component } from 'solid-js';

import { MAX_BPM, MIN_BPM, tempoService } from '../audio/services/Tempo';

function parseNumber(value: string): number | undefined {
	const parsed = Number(value);
	return value.trim() === '' || !Number.isFinite(parsed) ? undefined : parsed;
}

export const SettingsForm: Component = () => {
	function handleBpmChange(value: string): void {
		const bpm = parseNumber(value);
		if (bpm !== undefined) {
			tempoService.setBpm(bpm);
		}
	}

	return (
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
	);
};
