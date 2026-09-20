'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Mail, RefreshCw, Send, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Sticky, site-wide reminder shown only to signed-in accounts whose email is
 * still unverified (Google accounts are treated as verified and never see it).
 */
export default function EmailVerificationBanner() {
  const { user, isVerifiedUser, reloadUser, resendVerificationEmail, profileRevision } = useAuth();

  // Session-level dismissal, scoped to a single uid so switching accounts (or
  // signing back in) re-evaluates visibility.
  const [dismissedUid, setDismissedUid] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState<string | null>(null);
  const [checkSucceeded, setCheckSucceeded] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  // Tick down the resend cooldown once per second while it is active.
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((seconds) => (seconds <= 1 ? 0 : seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleCheckStatus = useCallback(async () => {
    setChecking(true);
    setCheckMessage(null);
    setCheckSucceeded(false);
    const verified = await reloadUser();
    setChecking(false);
    if (verified) {
      setCheckSucceeded(true);
      setCheckMessage('Verified! Enjoy your full member privileges.');
    } else {
      setCheckMessage('Still unverified. Please check your inbox and click the link.');
    }
  }, [reloadUser]);

  const handleResend = useCallback(async () => {
    if (resendCooldown > 0 || resending) return;
    setResending(true);
    setResendMessage(null);
    const result = await resendVerificationEmail();
    setResending(false);
    if (result.ok) {
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setResendMessage('Verification email sent. Check your inbox.');
    } else {
      setResendMessage("We couldn't send the email just now. Please try again shortly.");
    }
  }, [resendCooldown, resending, resendVerificationEmail]);

  // Read profileRevision so an external reload (UserProfile / Profile page)
  // that flips the verified state re-renders this banner and hides it.
  void profileRevision;

  if (!user || isVerifiedUser || dismissedUid === user.uid) {
    return null;
  }

  return (
    <div className="border-b border-amber-200/80 bg-amber-50/95 text-amber-900 text-xs sm:text-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
        {/* Message */}
        <div className="flex items-center gap-2 min-w-0">
          <Mail size={16} className="shrink-0" aria-hidden="true" />
          <p className="min-w-0">
            Please verify your email (
            <span className="font-medium break-all">{user.email}</span>) to unlock full member
            privileges (30 translations/hr, custom translators, and comments).
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCheckStatus}
            disabled={checking}
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {checking ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw size={14} aria-hidden="true" />
            )}
            {checking ? 'Checking…' : 'Check Verification'}
          </button>

          <button
            type="button"
            onClick={handleResend}
            disabled={resendCooldown > 0 || resending}
            className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-white/80 px-3 py-1.5 text-xs font-medium text-amber-800 shadow-sm transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send size={14} aria-hidden="true" />
            {resending
              ? 'Sending…'
              : resendCooldown > 0
                ? `Resend Verification Email (${resendCooldown}s)`
                : 'Resend Verification Email'}
          </button>

          <button
            type="button"
            onClick={() => setDismissedUid(user.uid)}
            aria-label="Dismiss verification reminder"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-amber-700 transition-colors hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Feedback spans the full width on wrap */}
        {checkMessage || resendMessage ? (
          <div className="flex w-full items-center gap-1.5 sm:hidden">
            {checkSucceeded && (
              <CheckCircle2 size={14} className="shrink-0 text-green-700" aria-hidden="true" />
            )}
            <p
              className={
                checkMessage && !checkSucceeded
                  ? 'text-xs text-amber-800'
                  : 'text-xs text-green-700'
              }
            >
              {checkMessage || resendMessage}
            </p>
          </div>
        ) : null}
      </div>

      {/* Desktop feedback line, kept out of the main flow row */}
      {checkMessage || resendMessage ? (
        <div className="mx-auto hidden max-w-7xl items-center gap-1.5 px-4 pb-2 sm:px-6 sm:flex lg:px-8">
          {checkMessage && checkSucceeded && (
            <CheckCircle2 size={14} className="shrink-0 text-green-700" aria-hidden="true" />
          )}
          {checkMessage && !checkSucceeded && (
            <AlertTriangle size={14} className="shrink-0 text-amber-700" aria-hidden="true" />
          )}
          <p
            className={
              checkMessage && !checkSucceeded ? 'text-xs text-amber-800' : 'text-xs text-green-700'
            }
          >
            {checkMessage || resendMessage}
          </p>
        </div>
      ) : null}
    </div>
  );
}
