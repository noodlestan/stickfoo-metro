/** @mocks HTMLDialogElement methods for browser-render tests in jsdom. */
export function installDialogMethodsStub(): () => void {
	const showModalDescriptor = Object.getOwnPropertyDescriptor(
		HTMLDialogElement.prototype,
		'showModal',
	);
	const closeDescriptor = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
	let focusTarget: HTMLElement | null = null;

	Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
		configurable: true,
		value: function showModal(this: HTMLDialogElement): void {
			focusTarget = document.activeElement instanceof HTMLElement ? document.activeElement : null;
			this.setAttribute('open', '');
		},
	});

	Object.defineProperty(HTMLDialogElement.prototype, 'close', {
		configurable: true,
		value: function close(this: HTMLDialogElement): void {
			this.removeAttribute('open');
			focusTarget?.focus();
			window.queueMicrotask(() => {
				this.dispatchEvent(new window.Event('animationend'));
			});
		},
	});

	function restoreDialogMethods(): void {
		if (showModalDescriptor) {
			Object.defineProperty(HTMLDialogElement.prototype, 'showModal', showModalDescriptor);
		} else {
			Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
		}

		if (closeDescriptor) {
			Object.defineProperty(HTMLDialogElement.prototype, 'close', closeDescriptor);
		} else {
			Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
		}
	}

	return restoreDialogMethods;
}
