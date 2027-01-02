import { Button } from '@no-comply/standard-ui';
import { type Component, For } from 'solid-js';

import { useAudioServices } from '../../providers/AudioServices';
import { PATTERN_LANES } from '../audio/services/Pattern';

import styles from './PatternGridEditor.module.scss';

export const PatternGridEditor: Component = () => {
	const { patternService } = useAudioServices();
	const steps = (): number[] =>
		Array.from({ length: patternService.stepsPerMeasure() }, (_, index) => index);

	return (
		<section class={styles.PatternGridEditor} aria-label="Pattern grid" data-pattern-grid-editor>
			<For each={PATTERN_LANES}>
				{lane => (
					<div class={styles.Lane} data-pattern-lane={lane.id}>
						<span class={styles.LaneLabel}>{lane.label}</span>
						<div class={styles.Steps}>
							<For each={steps()}>
								{step => (
									<Button
										variant="plain"
										classList={{ [styles.Cell]: true }}
										data-pattern-cell
										data-lane={lane.id}
										data-step={step}
										aria-label={`${lane.label} step ${step + 1}`}
										aria-pressed={patternService.isCellOn(lane.id, step)}
										onPress={() => patternService.toggleCell(lane.id, step)}
									/>
								)}
							</For>
						</div>
					</div>
				)}
			</For>
		</section>
	);
};
