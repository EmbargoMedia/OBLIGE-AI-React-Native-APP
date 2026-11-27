// Rendering policy only: no navigation, storage or application-state mutation.
export function canDisplayScreen(focused: boolean, navigatorFocused: boolean): boolean {
  return focused && navigatorFocused;
}
export function canDisplayScreenModal(requested: boolean, focused: boolean, dismissedOnBlur: boolean): boolean {
  return requested && focused && !dismissedOnBlur;
}
