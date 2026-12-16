'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import Link from 'next/link';
import { cn } from './cn';

interface DropdownMenuContextValue {
  close: () => void;
}

const DropdownMenuContext = createContext<DropdownMenuContextValue | null>(null);

export interface DropdownMenuProps {
  /** Trigger content rendered inside the built-in button. */
  trigger: React.ReactNode;
  /** Optional accessible label for the trigger button (e.g. icon-only trigger). */
  triggerLabel?: string;
  triggerClassName?: string;
  /** Horizontal alignment relative to the trigger. Defaults to 'right'. */
  align?: 'left' | 'right';
  /** Vertical placement relative to the trigger. Defaults to 'bottom'. */
  placement?: 'top' | 'bottom';
  /** Tailwind width class for the menu panel. Defaults to 'w-48'. */
  widthClass?: string;
  className?: string;
  menuClassName?: string;
  /** Close the menu when a menu item is clicked. Defaults to true. */
  closeOnItemClick?: boolean;
  children: React.ReactNode;
}

export function DropdownMenu({
  trigger,
  triggerLabel,
  triggerClassName,
  align = 'right',
  placement = 'bottom',
  widthClass = 'w-48',
  className,
  menuClassName,
  closeOnItemClick = true,
  children,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (target && containerRef.current && !containerRef.current.contains(target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      // Move focus to the first menu item on the next frame.
      window.requestAnimationFrame(() => {
        const first = containerRef.current?.querySelector<HTMLElement>(
          '[role="menuitem"]:not([aria-disabled="true"])',
        );
        first?.focus();
      });
    }
  };

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const items = Array.from(
      containerRef.current?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([aria-disabled="true"])',
      ) ?? [],
    );
    if (items.length === 0) return;
    event.preventDefault();
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    const delta = event.key === 'ArrowDown' ? 1 : -1;
    const nextIndex =
      currentIndex === -1
        ? delta === 1
          ? 0
          : items.length - 1
        : (currentIndex + delta + items.length) % items.length;
    items[nextIndex]?.focus();
  };

  return (
    <DropdownMenuContext.Provider value={{ close: closeOnItemClick ? close : () => {} }}>
      <div ref={containerRef} className={cn('relative inline-block', className)}>
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          aria-label={triggerLabel}
          onClick={() => setOpen((prev) => !prev)}
          onKeyDown={handleTriggerKeyDown}
          className={cn(
            'inline-flex items-center justify-center rounded-lg transition-colors duration-150',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30',
            triggerClassName,
          )}
        >
          {trigger}
        </button>

        {open && (
          <div
            id={menuId}
            role="menu"
            onKeyDown={handleMenuKeyDown}
            className={cn(
              'absolute z-50 rounded-xl border border-slate-200 bg-white p-1 shadow-lg ring-1 ring-slate-900/5',
              widthClass,
              align === 'right' ? 'right-0' : 'left-0',
              placement === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
              menuClassName,
            )}
          >
            {children}
          </div>
        )}
      </div>
    </DropdownMenuContext.Provider>
  );
}

export interface MenuItemProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'disabled'> {
  icon?: React.ReactNode;
  href?: string;
  disabled?: boolean;
  danger?: boolean;
  active?: boolean;
  /** Keep menu open after click. */
  keepOpen?: boolean;
}

export function MenuItem({
  icon,
  href,
  disabled = false,
  danger = false,
  active = false,
  keepOpen = false,
  className,
  children,
  onClick,
  ...props
}: MenuItemProps) {
  const ctx = useContext(DropdownMenuContext);

  const itemClasses = cn(
    'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-medium',
    'transition-colors duration-100 outline-none',
    'focus-visible:bg-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-500/30',
    danger
      ? 'text-red-600 hover:bg-red-50 focus:bg-red-50'
      : active
        ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-50'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 focus:bg-slate-100',
    disabled && 'pointer-events-none opacity-50',
    className,
  );

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    if (!keepOpen) ctx?.close();
  };

  const content = (
    <>
      {icon ? (
        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </>
  );

  if (href && !disabled) {
    return (
      <Link
        href={href}
        role="menuitem"
        tabIndex={0}
        className={itemClasses}
        onClick={(event) => {
          handleClick(event);
          onClick?.(event as unknown as React.MouseEvent<HTMLButtonElement>);
        }}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled || undefined}
      className={itemClasses}
      onClick={(event) => {
        handleClick(event);
        onClick?.(event);
      }}
      {...props}
    >
      {content}
    </button>
  );
}

export default DropdownMenu;
