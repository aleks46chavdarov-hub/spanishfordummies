export type ButtonVariant = 'primary' | 'secondary' | 'ghost'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary shadow-card hover:brightness-105 active:brightness-95',
  secondary: 'bg-surface text-ink border border-line hover:bg-surface-2',
  ghost: 'text-ink hover:bg-surface-2',
}

// Defaults that a className can replace. Both can't just be listed: in the CSS a smaller padding, height or text
// size comes before the default and would lose to it.
const defaults: [RegExp, string][] = [
  [/(^|\s)px?-\S+/, 'px-5'],
  [/(^|\s)min-h-\S+/, 'min-h-11'],
  [/(^|\s)text-(xs|sm|base|lg|xl|\[[\d.]+px\])(\s|$)/, 'text-[15px]'],
]

/** Button look for links (a link must not contain a button). */
export function buttonClass(variant: ButtonVariant = 'primary', className = '') {
  const base = defaults
    .filter(([re]) => !re.test(className))
    .map(([, c]) => c)
    .join(' ')
  return `inline-flex ${base} items-center justify-center gap-2 rounded-2xl font-semibold transition active:scale-[0.98] disabled:opacity-50 ${variants[variant]} ${className}`
}
