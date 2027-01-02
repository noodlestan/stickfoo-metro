import { Field, Flex, RangeInput, Select } from '@no-comply/standard-ui';
import { type Component, For } from 'solid-js';

import type { FlashBeatOptions } from '../flash/BeatSpaces';

export type FlashOptionsProps = {
	options: FlashBeatOptions;
	onChange: (options: FlashBeatOptions) => void;
};

const NUMBER_WEIGHTS = [400, 700] as const;

function parseInteger(value: string): number | undefined {
	const parsed = Number(value);
	return value.trim() === '' || !Number.isFinite(parsed) ? undefined : Math.trunc(parsed);
}

export const FlashOptions: Component<FlashOptionsProps> = props => {
	function handleColourChange(
		key: 'currentColour' | 'previousColour' | 'upcomingColour' | 'numberColour',
	) {
		return (value: string): void => {
			props.onChange({ ...props.options, [key]: value });
		};
	}

	function handleNumberWeightChange(value: string): void {
		const weight = parseInteger(value);
		if (weight !== undefined) {
			props.onChange({ ...props.options, numberWeight: weight });
		}
	}

	function handleNumberScaleChange(value: string): void {
		const scale = parseInteger(value);
		if (scale !== undefined) {
			props.onChange({ ...props.options, numberScaleVmin: scale });
		}
	}

	return (
		<Flex direction="column" gap="s">
			<Flex gap="s" align="center">
				<Field label="Current beat colour">
					{({ field }) => (
						<input
							id={field.$input.id}
							type="color"
							value={props.options.currentColour}
							onInput={event => handleColourChange('currentColour')(event.currentTarget.value)}
						/>
					)}
				</Field>
				<Field label="Previous beat colour">
					{({ field }) => (
						<input
							id={field.$input.id}
							type="color"
							value={props.options.previousColour}
							onInput={event => handleColourChange('previousColour')(event.currentTarget.value)}
						/>
					)}
				</Field>
				<Field label="Upcoming beat colour">
					{({ field }) => (
						<input
							id={field.$input.id}
							type="color"
							value={props.options.upcomingColour}
							onInput={event => handleColourChange('upcomingColour')(event.currentTarget.value)}
						/>
					)}
				</Field>
				<Field label="Beat number colour">
					{({ field }) => (
						<input
							id={field.$input.id}
							type="color"
							value={props.options.numberColour}
							onInput={event => handleColourChange('numberColour')(event.currentTarget.value)}
						/>
					)}
				</Field>
			</Flex>
			<Flex gap="s" align="center">
				<Field label="Beat number weight">
					{({ field }) => (
						<Select
							id={field.$input.id}
							value={String(props.options.numberWeight)}
							onValueChange={handleNumberWeightChange}
						>
							<For each={NUMBER_WEIGHTS}>
								{weight => <option value={String(weight)}>{weight}</option>}
							</For>
						</Select>
					)}
				</Field>
				<Field label="Beat number size">
					{({ field }) => (
						<RangeInput
							{...field.$input}
							value={String(props.options.numberScaleVmin)}
							min={30}
							max={120}
							step={5}
							onValueChange={handleNumberScaleChange}
						/>
					)}
				</Field>
				<span>{props.options.numberScaleVmin}vmin</span>
			</Flex>
		</Flex>
	);
};
