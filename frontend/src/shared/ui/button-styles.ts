const appearances = {
  primary:
    'sg:border-transparent sg:bg-action sg:text-on-action sg:disabled:bg-disabled-action sg:aria-disabled:bg-paper sg:aria-disabled:text-ink sg:[&.action-prompt]:bg-peach sg:[&.action-prompt]:border-focus sg:[&.action-prompt]:text-accent',
  secondary: 'sg:border-transparent sg:bg-paper sg:text-ink',
  outline: 'sg:border-divider sg:bg-surface sg:text-ink',
  assist: 'sg:flex sg:w-full sg:min-w-0 sg:break-keep sg:items-center sg:justify-center sg:gap-1.5 sg:border-divider sg:bg-surface sg:text-ink sg:hover:border-focus sg:active:bg-peach sg:aria-pressed:border-focus sg:aria-pressed:bg-peach sg:[&_svg]:size-4 sg:[&_svg]:shrink-0 sg:[&_svg]:text-accent',
  accent: 'sg:border-transparent sg:bg-peach sg:text-accent',
  text: 'sg:border-transparent sg:bg-transparent sg:text-muted',
  link: 'sg:border-transparent sg:bg-transparent sg:text-accent',
  row: 'sg:box-border sg:w-full sg:min-h-touch sg:cursor-pointer sg:border-0 sg:bg-transparent sg:text-ink sg:hover:bg-paper sg:active:bg-peach sg:disabled:cursor-default',
} as const;
export type ButtonVariant = keyof typeof appearances;
type ButtonSize = 'normal' | 'compact' | 'icon';
export interface ButtonAppearance {
  variant: ButtonVariant;
  size?: ButtonSize;
  shape?: 'rounded' | 'round';
}
export function buttonStyles({ variant, size = 'normal', shape = 'rounded' }: ButtonAppearance) {
  if (variant === 'row') return appearances.row;
  const light = variant === 'link' || variant === 'text' || variant === 'assist';
  const dimensions =
    size === 'icon'
      ? 'sg:inline-grid sg:place-items-center sg:flex-none sg:size-touch sg:p-0'
      : light
        ? 'sg:min-h-touch sg:px-1 sg:py-1 sg:text-note'
        : size === 'compact'
          ? 'sg:min-h-touch sg:px-3 sg:py-2 sg:text-note'
          : 'sg:min-h-[52px] sg:px-4 sg:py-2 sg:text-[17px]';
  return [
    'sg:box-border sg:border sg:border-solid sg:cursor-pointer sg:font-action sg:leading-[1.3] sg:disabled:cursor-default sg:aria-disabled:cursor-progress',
    shape === 'round' ? 'sg:rounded-full' : 'sg:rounded-control',
    dimensions,
    appearances[variant],
  ].join(' ');
}
