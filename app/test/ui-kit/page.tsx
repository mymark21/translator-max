import React from 'react';
import type { Metadata } from 'next';
import {
  ArrowRight,
  Copy,
  Download,
  MoreHorizontal,
  RefreshCw,
  Sparkles,
  Star,
  Trash2,
  Type,
} from 'lucide-react';
import {
  Badge,
  Button,
  DropdownMenu,
  IconButton,
  InstantLink,
  MenuItem,
  NoticeBanner,
} from '@/components/ui';
import { TranslatorShell } from '@/components/workspace/TranslatorShell';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'UI Kit Inspection - Translator Max',
  description: 'Internal visual showcase of Translator Max UI primitives.',
  robots: {
    index: false,
    follow: false,
  },
};

const BUTTON_VARIANTS = [
  'primary',
  'secondary',
  'ghost',
  'dark',
  'pro',
  'danger',
  'success',
] as const;

const BUTTON_SIZES = ['sm', 'md', 'lg'] as const;

const BADGE_VARIANTS = ['neutral', 'brand', 'pro', 'success', 'warning'] as const;

const NOTICE_VARIANTS = ['error', 'warning', 'info', 'pro'] as const;

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-slate-600">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export default function UiKitInspectionPage() {
  return (
    <div className="bg-slate-50 pb-16">
      <div className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6 sm:pt-10 lg:px-8">
        <header className="mb-8 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">Internal</Badge>
            <Badge variant="neutral">/test/ui-kit</Badge>
          </div>
          <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
            UI Kit Inspection
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Static showcase of the shared design-system primitives in{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">
              components/ui
            </code>{' '}
            plus a live preview of the dual-pane TranslatorShell.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <InstantLink
              href="/about"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            >
              InstantLink to /about
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </InstantLink>
            <InstantLink
              href="/translators"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
            >
              InstantLink to /translators
            </InstantLink>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-5">
          <Section
            title="Button"
            description="All variants, sizes, and rounded options."
          >
            <div className="space-y-6">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Variants (size md)
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  {BUTTON_VARIANTS.map((variant) => (
                    <Button key={variant} variant={variant}>
                      {variant}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Sizes (variant primary)
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  {BUTTON_SIZES.map((size) => (
                    <Button key={size} size={size}>
                      {size} button
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Rounded &amp; icon / disabled states
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button rounded="xl">rounded xl</Button>
                  <Button rounded="lg" variant="secondary">
                    rounded lg
                  </Button>
                  <Button rounded="full" variant="dark">
                    rounded full
                  </Button>
                  <Button variant="primary" disabled>
                    disabled
                  </Button>
                  <Button variant="secondary">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    With icon
                  </Button>
                </div>
              </div>
            </div>
          </Section>

          <Section
            title="IconButton & Badge"
            description="Compact icon actions and status chips."
          >
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  IconButton variants / sizes / active
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <IconButton variant="ghost" aria-label="Copy">
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton variant="subtle" aria-label="Download">
                    <Download className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton variant="danger" aria-label="Delete">
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton variant="ghost" size="sm" aria-label="Refresh small">
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton variant="ghost" active aria-label="Star active">
                    <Star className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton variant="subtle" active aria-label="Type active">
                    <Type className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton variant="danger" active aria-label="Delete active">
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton variant="ghost" disabled aria-label="Disabled refresh">
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Badge variants
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {BADGE_VARIANTS.map((variant) => (
                    <Badge key={variant} variant={variant}>
                      {variant}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </Section>

          <Section
            title="DropdownMenu"
            description="Interactive trigger + menu items (links, active, disabled, danger)."
          >
            <div className="flex flex-wrap items-center gap-3">
              <DropdownMenu
                trigger={
                  <span className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50">
                    More actions
                    <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                  </span>
                }
                triggerLabel="More actions"
              >
                <MenuItem icon={<Copy className="h-4 w-4" />}>Copy translation</MenuItem>
                <MenuItem icon={<Download className="h-4 w-4" />}>Download .txt</MenuItem>
                <MenuItem icon={<Star className="h-4 w-4" />} active>
                  Saved phrase
                </MenuItem>
                <MenuItem href="/about" icon={<ArrowRight className="h-4 w-4" />}>
                  About (link item)
                </MenuItem>
                <MenuItem disabled icon={<Sparkles className="h-4 w-4" />}>
                  Disabled action
                </MenuItem>
                <MenuItem danger icon={<Trash2 className="h-4 w-4" />}>
                  Delete history
                </MenuItem>
              </DropdownMenu>

              <DropdownMenu
                align="left"
                placement="top"
                widthClass="w-52"
                trigger={<MoreHorizontal className="h-4 w-4" aria-hidden="true" />}
                triggerLabel="Left aligned menu"
                triggerClassName="h-9 w-9 text-slate-600 hover:bg-slate-100"
              >
                <MenuItem keepOpen icon={<Sparkles className="h-4 w-4" />}>
                  Stay open item
                </MenuItem>
                <MenuItem>Plain item</MenuItem>
              </DropdownMenu>
            </div>
          </Section>

          <Section
            title="NoticeBanner"
            description="Calm inline feedback for errors, warnings, info, and Pro."
          >
            <div className="grid grid-cols-1 gap-3">
              {NOTICE_VARIANTS.map((variant) => (
                <NoticeBanner
                  key={variant}
                  variant={variant}
                  title={`${variant.charAt(0).toUpperCase()}${variant.slice(1)} notice`}
                  action={
                    variant === 'error' ? (
                      <Button size="sm" variant="secondary">
                        Retry
                      </Button>
                    ) : variant === 'pro' ? (
                      <Button size="sm" variant="pro">
                        Upgrade
                      </Button>
                    ) : undefined
                  }
                >
                  Short sample copy for the {variant} banner variant.
                </NoticeBanner>
              ))}
              <NoticeBanner
                variant="info"
                title="Calm inline info"
                action={
                  <Button size="sm" variant="ghost">
                    Dismiss
                  </Button>
                }
              >
                This banner shows the optional inline action / dismiss layout.
              </NoticeBanner>
            </div>
          </Section>

          <Section
            title="TranslatorShell"
            description="Static preview of the centered dual-pane workspace skeleton."
          >
            <TranslatorShell
              headerBar={
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Badge variant="brand">Auto-detect</Badge>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <Badge variant="neutral">English</Badge>
                  </div>
                  <span className="text-xs text-slate-500">Tone: Neutral</span>
                </div>
              }
              sourceLabel={
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Source
                </span>
              }
              sourceActions={
                <IconButton variant="ghost" size="sm" aria-label="Clear source">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </IconButton>
              }
              sourceBody={
                <p className="text-sm leading-6 text-slate-800">
                  Good design systems keep surfaces calm, borders quiet, and{' '}
                  <span className="font-medium text-indigo-700">indigo</span>{' '}
                  for primary actions.
                </p>
              }
              sourceFooter={
                <>
                  <span className="text-xs text-slate-500">142 / 5,000 characters</span>
                  <Button size="sm" variant="primary">
                    Translate
                  </Button>
                </>
              }
              targetLabel={
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Translation
                </span>
              }
              targetActions={
                <>
                  <IconButton variant="ghost" size="sm" aria-label="Copy translation">
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton variant="ghost" size="sm" aria-label="Download translation">
                    <Download className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                </>
              }
              targetBody={
                <p className="text-sm leading-6 text-slate-800">
                  A well-kept design system keeps surfaces calm, borders quiet, and{' '}
                  <span className="font-medium text-indigo-700">indigo</span>{' '}
                  for primary actions.
                </p>
              }
              targetFooter={
                <span className="text-xs text-slate-500">Static preview only — no API call</span>
              }
            />
          </Section>
        </div>
      </div>
    </div>
  );
}
