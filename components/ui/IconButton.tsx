import React from 'react';
import { cn } from './cn';

export type IconButtonVariant = 'ghost' | 'subtle' | 'danger';
export type IconButtonSize = 'sm' | 'md';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  /** Toggled / selected state (e.g. active toolbar toggle). */
  active?: boolean;
}

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  ghost:
    'text-slate-500 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200',
  subtle:
    'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 active:bg-slate-300',
  danger:
    'text-slate-500 hover:bg-red-50 hover:text-red-600 active:bg-red-100',
};

const ACTIVE_CLASSES: Record<IconButtonVariant, string> = {
  ghost: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 hover:text-indigo-700',
  subtle: 'bg-white text-slate-900 shadow-sm hover:bg-white hover:text-slate-900',
  danger: 'bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-600',
};

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-9 w-9',
};

const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    variant = 'ghost',
    size = 'md',
    active = false,
    type = 'button',
    className,
    "aria-pressed": ariaPressed,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-pressed={ariaPressed ?? (active ? true : undefined)}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent',
        'transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 focus-visible:ring-offset-1 focus-visible:ring-offset-white',
        'active:scale-[0.97]',
        'disabled:pointer-events-none disabled:opacity-50',
        SIZE_CLASSES[size],
        active ? ACTIVE_CLASSES[variant] : VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
});

export default IconButton;
export { IconButton };
