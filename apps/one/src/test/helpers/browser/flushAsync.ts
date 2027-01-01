export async function flushAsync(): Promise<void> {
	await new Promise<void>(resolve => window.setTimeout(resolve, 0));
	await new Promise<void>(resolve => window.setTimeout(resolve, 0));
}
