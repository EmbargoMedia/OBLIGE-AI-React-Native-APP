import { canDisplayScreen, canDisplayScreenModal } from '@/core/privacy/services/screenIsolationService';

function check(condition: boolean, message: string) { if (!condition) throw new Error(message); }
// Pure policy regression checks. These do not replace installed-device UI tests.
export function runScreenIsolationChecks() {
  for (const focused of [false, true]) {
    for (const navigatorFocused of [false, true]) {
      check(canDisplayScreen(focused, navigatorFocused) === (focused && navigatorFocused), 'Both local focus and navigator focus are required.');
    }
  }
  for (const requested of [false, true]) {
    for (const focused of [false, true]) {
      for (const dismissed of [false, true]) {
        check(canDisplayScreenModal(requested, focused, dismissed) === (requested && focused && !dismissed), 'Only a requested modal owned by a focused, non-dismissed screen can be displayed.');
      }
    }
  }
  check(!canDisplayScreen(true, false), 'A stale focused render must not show after navigator blur.');
  check(!canDisplayScreenModal(true, false, false), 'A retained or late-opening modal must not leak over another route.');
  check(!canDisplayScreenModal(true, true, true), 'Returning to a route must not reopen a dismissed modal, including when its busy close handler was ignored.');
  check(canDisplayScreenModal(true, true, false), 'An intentional new dialog request on the active screen must remain available.');
  const routes = ['home', 'hearing', 'cognition', 'books', 'library', 'community', 'account'];
  for (let step = 0; step < 100; step += 1) {
    const selected = step % routes.length;
    const visible = routes.filter((_route, index) => canDisplayScreen(true, index === selected));
    check(visible.length === 1 && visible[0] === routes[selected], 'Repeated forward/back tab selection must expose exactly one selected scene.');
    const modals = routes.filter((_route, index) => canDisplayScreenModal(true, index === selected, false));
    check(modals.length === 1 && modals[0] === routes[selected], 'Inactive page modal requests must stay hidden.');
  }
  // An inner sound route may be locally selected while the outer tab/root
  // is inactive. Parent navigator focus must also gate the screen and modal.
  check(!canDisplayScreen(true, false) && !canDisplayScreenModal(true, false, false), 'Nested navigator focus cannot override its inactive parent.');
  return { passed: true };
}
