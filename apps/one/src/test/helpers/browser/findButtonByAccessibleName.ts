export function findButtonByAccessibleName(
	root: HTMLElement,
	accessibleName: string,
): HTMLButtonElement {
	const button = Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(candidate => {
		const candidateName = candidate.getAttribute('aria-label') ?? candidate.textContent;

		return candidateName?.trim() === accessibleName;
	});

	if (button === undefined) {
		throw new Error(`Expected a "${accessibleName}" button to be rendered.`);
	}

	return button;
}

export function findButtonsByAccessibleName(
	root: HTMLElement,
	accessibleName: string,
): HTMLButtonElement[] {
	return Array.from(root.querySelectorAll<HTMLButtonElement>('button')).filter(candidate => {
		const candidateName = candidate.getAttribute('aria-label') ?? candidate.textContent;

		return candidateName?.trim() === accessibleName;
	});
}
