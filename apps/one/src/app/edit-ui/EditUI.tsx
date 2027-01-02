import { type Component, Show } from 'solid-js';

import { useAudioServices } from '../../providers/AudioServices';

import styles from './EditUI.module.scss';
import { MeasureGroup } from './MeasureGroup';
import { OptionGroup } from './OptionGroup';
import { PatternGridEditor } from './PatternGridEditor';

// Single mode-specific grid-editor slot: Metro keeps its empty slot until the
// Metro Accents Editor milestone; Pattern renders its fixed-lane grid.
export const MetroGridEditorSlot: Component = () => null;

export const EditUI: Component = () => {
	const { modeService } = useAudioServices();

	return (
		<div class={styles.EditUI} data-edit-ui>
			<OptionGroup title="Measure" expandedByDefault>
				<MeasureGroup />
			</OptionGroup>
			<Show when={modeService.mode() === 'pattern'} fallback={<MetroGridEditorSlot />}>
				<PatternGridEditor />
			</Show>
		</div>
	);
};
