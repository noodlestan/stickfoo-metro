export function findLabelledControl<T extends HTMLElement>(
	root: HTMLElement | Document,
	labelText: string,
): T {
	const label = Array.from(root.querySelectorAll('label')).find(
		candidate => candidate.textContent?.trim() === labelText,
	);
	const control = label?.htmlFor === undefined ? null : document.getElementById(label.htmlFor);

	if (control === null) {
		throw new Error(`Expected the ${labelText} control to be rendered.`);
	}

	return control as T;
}
