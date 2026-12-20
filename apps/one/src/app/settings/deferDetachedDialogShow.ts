/** @provides a deferred showModal workaround for detached dialogs. */

// TODO: Temporary workaround for @no-comply/standard-ui@0.0.11; remove after an upstream fix.
let isInstalled = false;

export function deferDetachedDialogShow(): void {
	if (isInstalled || typeof HTMLDialogElement === 'undefined') {
		return;
	}

	const dialogPrototype = HTMLDialogElement.prototype;
	const nativeShowModal = dialogPrototype.showModal;
	if (typeof nativeShowModal !== 'function') {
		return;
	}

	try {
		dialogPrototype.showModal = function showModal(this: HTMLDialogElement): void {
			if (this.isConnected) {
				nativeShowModal.call(this);
				return;
			}

			const showWhenConnected = (): void => {
				if (!this.isConnected) {
					requestAnimationFrame(showWhenConnected);
					return;
				}

				nativeShowModal.call(this);
			};

			queueMicrotask(showWhenConnected);
		};
		isInstalled = true;
	} catch {
		// Leave the native implementation unchanged when the prototype cannot be patched.
	}
}
