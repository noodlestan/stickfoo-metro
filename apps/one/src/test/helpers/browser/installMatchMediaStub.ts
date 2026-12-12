/** @provides a matchMedia stub for browser-render tests. */
export function installMatchMediaStub(): () => void {
	const matchMediaDescriptor = Object.getOwnPropertyDescriptor(window, 'matchMedia');
	const mediaQuery = {
		matches: false,
		media: '(prefers-color-scheme: dark)',
		onchange: null,
		addListener: () => undefined,
		removeListener: () => undefined,
		addEventListener: () => undefined,
		removeEventListener: () => undefined,
		dispatchEvent: () => false,
	} as MediaQueryList;

	Object.defineProperty(window, 'matchMedia', {
		configurable: true,
		value: () => mediaQuery,
	});

	function restoreMatchMedia(): void {
		if (matchMediaDescriptor) {
			Object.defineProperty(window, 'matchMedia', matchMediaDescriptor);
		} else {
			Reflect.deleteProperty(window, 'matchMedia');
		}
	}

	return restoreMatchMedia;
}
