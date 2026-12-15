export const PRO_HINT_KEY = 'tm:pro_hint';
export const AUTH_HINT_KEY = 'tm:auth_hint';

export interface AdSenseGateState {
  isPro: boolean;
  resolved: boolean;
  statusError: boolean;
}

export interface AdSlotMountGateState extends AdSenseGateState {
  suppressed: boolean;
  isPlaceholder: boolean;
}

export interface AdContainerHideState {
  isPro: boolean;
  statusError: boolean;
  suppressed: boolean;
}

/**
 * Only load the global AdSense script once the user's Pro state is affirmatively
 * resolved as free and no subscription status error occurred (fail-closed).
 */
export function shouldLoadAdSense({ isPro, resolved, statusError }: AdSenseGateState): boolean {
  return !isPro && resolved && !statusError;
}

/**
 * Only mount & push an `<ins class="adsbygoogle">` unit when the user is
 * confirmed free, subscription check succeeded without error, slot isn't
 * creator-suppressed, and we are not in placeholder mode.
 */
export function shouldMountAdUnit({
  isPro,
  resolved,
  statusError,
  suppressed,
  isPlaceholder,
}: AdSlotMountGateState): boolean {
  return !isPro && resolved && !statusError && !suppressed && !isPlaceholder;
}

/**
 * Return `true` when the entire ad container should return `null` (0 DOM nodes).
 * Returning Pro users (`isPro: true`), error states, and creator-suppressed
 * pages never render ad frames or "Remove this ad" links.
 */
export function shouldHideAdContainer({
  isPro,
  statusError,
  suppressed,
}: AdContainerHideState): boolean {
  return isPro || suppressed || statusError;
}
