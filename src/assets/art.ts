import emptyNotebook from './illustrations/empty-notebook.webp'
import emptyReviewDone from './illustrations/empty-review-done.webp'
import grammar from './illustrations/grammar.webp'
import hero from './illustrations/hero.webp'
import icon from './illustrations/icon.webp'
import logomark from './illustrations/logomark.webp'
import numbersTime from './illustrations/numbers-time.webp'
import offline from './illustrations/offline.webp'
import onboardingCapture from './illustrations/onboarding-capture.webp'
import onboardingProgress from './illustrations/onboarding-progress.webp'
import onboardingReview from './illustrations/onboarding-review.webp'
import verbs from './illustrations/verbs.webp'

/** All illustrations (built from design/illustrations by scripts/build-assets.py). */
export const art = {
  emptyNotebook,
  emptyReviewDone,
  grammar,
  hero,
  icon,
  logomark,
  numbersTime,
  offline,
  onboardingCapture,
  onboardingProgress,
  onboardingReview,
  verbs,
}
export type ArtName = keyof typeof art
