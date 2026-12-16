import React from 'react';
import { cn } from './cn';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'dark'
  | 'pro'
  | 'danger'
  | 'success';

export type ButtonSize = 'sm' | 'md' | 'lg';
export type ButtonRounded = 'xl' | 'lg' | 'full';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  rounded?: ButtonRounded;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 active:bg-indigo-800 border border-transparent',
  secondary:
    'bg-white text-slate-700 border border-slate-200 shadow-sm hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900 active:bg-slate-100',
  ghost:
    'bg-transparent text-slate-600 border border-transparent hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200',
  dark:
    'bg-slate-900 text-white shadow-sm hover:bg-slate-800 active:bg-slate-950 border border-transparent',
  pro:
    'border border-gold-300/80 bg-gradient-to-r from-gold-50 to-gold-100 text-gold-900 shadow-sm hover:from-gold-100 hover:to-gold-200 hover:border-gold-400 active:from-gold-200 active:to-gold-200',
  danger:
    'bg-red-600 text-white shadow-sm hover:bg-red-700 active:bg-red-800 border border-transparent',
  success:
    'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 active:bg-emerald-800 border border-transparent',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-2.5 text-xs gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-1.5',
  lg: 'h-11 px-5 text-sm gap-2',
};

const ROUNDED_CLASSES: Record<ButtonRounded, string> = {
  xl: 'rounded-xl',
  lg: 'rounded-lg',
  full: 'rounded-full',
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    rounded = 'xl',
    type = 'button',
    className,
    disabled,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap font-medium select-none',
        'transition-[background-color,border-color,color,box-shadow,transform] duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 focus-visible:ring-offset-2 focus-visible:ring-offset-white',
        'active:scale-[0.98]',
        'disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        ROUNDED_CLASSES[rounded],
        className,
      )}
      {...props}
    />
  );
});

export default Button;
export { Button };
