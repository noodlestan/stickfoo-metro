import { type Component, For, Show } from 'solid-js';

import { type BeatSpacesProps, getBeatState } from '../../flash/BeatSpaces';

import styles from './LedSpaces.module.scss';

export type LedOptions = {
	ledSize: number;
	ledSpacing: number;
	onColour: string;
	offColour: string;
	showLoopCount: boolean;
};

export const DEFAULT_LED_OPTIONS: LedOptions = {
	ledSize: 32,
	ledSpacing: 12,
	onColour: '#ffffff',
	offColour: '#3a3a3a',
	showLoopCount: false,
};

export type LedSpacesProps = Pick<BeatSpacesProps, 'beatsPerMeasure' | 'currentBeat'> & {
	options?: LedOptions;
	loopCount?: number;
};

export const LedSpaces: Component<LedSpacesProps> = props => {
	const options = (): LedOptions => props.options ?? DEFAULT_LED_OPTIONS;
	const beatNumbers = () => Array.from({ length: props.beatsPerMeasure }, (_, index) => index + 1);

	return (
		<div class={styles.LedSpaces}>
			<ol
				class={styles['-List']}
				aria-label="LEDs"
				data-leds
				style={{
					'--__led-size': `${options().ledSize}px`,
					'--__led-gap': `${options().ledSpacing}px`,
					'--__led-on': options().onColour,
					'--__led-off': options().offColour,
				}}
			>
				<For each={beatNumbers()}>
					{beat => (
						<li class={styles['-Led']} data-state={getBeatState(beat, props.currentBeat ?? 1)}>
							<span class={styles['-Dot']} aria-hidden="true" />
						</li>
					)}
				</For>
			</ol>
			<Show when={options().showLoopCount}>
				<p class={styles['-Readout']}>Loops: {props.loopCount ?? 0}</p>
			</Show>
		</div>
	);
};
