import { Field, Flex, RangeInput } from '@no-comply/standard-ui';
import { type Component } from 'solid-js';

import type { LedOptions } from '../visualisations/leds/LedSpaces';

export type LedOptionsProps = {
	options: LedOptions;
	onChange: (options: LedOptions) => void;
};

function parseInteger(value: string): number | undefined {
	const parsed = Number(value);
	return value.trim() === '' || !Number.isFinite(parsed) ? undefined : Math.trunc(parsed);
}

export const LedOptionsView: Component<LedOptionsProps> = props => {
	function handleLedSizeChange(value: string): void {
		const ledSize = parseInteger(value);
		if (ledSize !== undefined) {
			props.onChange({ ...props.options, ledSize });
		}
	}

	function handleLedSpacingChange(value: string): void {
		const ledSpacing = parseInteger(value);
		if (ledSpacing !== undefined) {
			props.onChange({ ...props.options, ledSpacing });
		}
	}

	function handleOnColourChange(value: string): void {
		props.onChange({ ...props.options, onColour: value });
	}

	function handleOffColourChange(value: string): void {
		props.onChange({ ...props.options, offColour: value });
	}

	function handleShowLoopCountChange(event: Event): void {
		props.onChange({
			...props.options,
			showLoopCount: (event.currentTarget as HTMLInputElement).checked,
		});
	}

	return (
		<Flex direction="column" gap="s">
			<Flex gap="s" align="center">
				<Field label="LED size">
					{({ field }) => (
						<RangeInput
							{...field.$input}
							value={String(props.options.ledSize)}
							min={16}
							max={64}
							step={4}
							onValueChange={handleLedSizeChange}
						/>
					)}
				</Field>
				<span>{props.options.ledSize}px</span>
				<Field label="LED spacing">
					{({ field }) => (
						<RangeInput
							{...field.$input}
							value={String(props.options.ledSpacing)}
							min={4}
							max={32}
							step={2}
							onValueChange={handleLedSpacingChange}
						/>
					)}
				</Field>
				<span>{props.options.ledSpacing}px</span>
			</Flex>
			<Flex gap="s" align="center">
				<Field label="Lit colour">
					{({ field }) => (
						<input
							id={field.$input.id}
							type="color"
							value={props.options.onColour}
							onInput={event => handleOnColourChange(event.currentTarget.value)}
						/>
					)}
				</Field>
				<Field label="Unlit colour">
					{({ field }) => (
						<input
							id={field.$input.id}
							type="color"
							value={props.options.offColour}
							onInput={event => handleOffColourChange(event.currentTarget.value)}
						/>
					)}
				</Field>
				<Field label="Show loop count">
					{({ field }) => (
						<input
							id={field.$input.id}
							type="checkbox"
							checked={props.options.showLoopCount}
							onChange={handleShowLoopCountChange}
						/>
					)}
				</Field>
			</Flex>
		</Flex>
	);
};
