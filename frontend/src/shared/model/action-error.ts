// Only messages written for a specific recovery action may reach a screen.
// Network failures, browser errors and malformed responses use the caller's wording.
export class ActionError extends Error {}

export function actionErrorMessage(error: unknown, fallback: string) {
  return error instanceof ActionError ? error.message : fallback;
}
