'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import {
  MIN_PASSWORD_LENGTH,
  describeAuthError,
  validateEmail,
  validatePassword,
} from '../../lib/auth-utils';

type AuthView = 'password' | 'reset' | 'reset-sent' | 'account-created';
type AuthMode = 'sign-in' | 'create-account';

const inputBase =
  'mt-1.5 w-full rounded-lg border bg-white px-3 py-2.5 text-base text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-indigo-600/30 focus-visible:border-indigo-600';

const primaryButton =
  'inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60';

const outlineButton =
  'inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60';

const textButton =
  'rounded font-medium text-indigo-600 transition-colors hover:text-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function AuthDialog() {
  const {
    loading,
    authDialogOpen,
    closeAuthDialog,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    sendPasswordReset,
  } = useAuth();

  const titleId = useId();
  const descriptionId = useId();
  const emailInputId = useId();
  const passwordInputId = useId();
  const emailErrorId = useId();
  const passwordErrorId = useId();
  const formErrorId = useId();
  const noticeId = useId();

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const [view, setView] = useState<AuthView>('password');
  const [mode, setMode] = useState<AuthMode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [accountCreatedEmailSent, setAccountCreatedEmailSent] = useState(true);
  // Email of the Google identity awaiting a link, used to tailor in-line copy.
  const [pendingGoogleEmail, setPendingGoogleEmail] = useState<string | null>(null);

  const accountExistsHint = 'Sign in with your email and password to link Google.';

  // Open/close the native dialog in sync with the global flag. Native
  // showModal() gives us Escape handling, focus trapping and inertness for free.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (authDialogOpen) {
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
      if (!dialog.open) {
        dialog.showModal();
      }
      // Move focus into the dialog once the browser has laid it out.
      window.requestAnimationFrame(() => emailInputRef.current?.focus());
    } else if (dialog.open) {
      dialog.close();
    }
  }, [authDialogOpen]);

  // Restore focus to the element that opened the dialog.
  useEffect(() => {
    if (!authDialogOpen) {
      restoreFocusRef.current?.focus?.();
      restoreFocusRef.current = null;
    }
  }, [authDialogOpen]);

  // Reset transient state each time the dialog is opened fresh.
  useEffect(() => {
    if (!authDialogOpen) {
      return;
    }
    setView('password');
    setMode('sign-in');
    setPassword('');
    setEmailError(null);
    setPasswordError(null);
    setFormError(null);
    setNotice(null);
    setPendingGoogleEmail(null);
  }, [authDialogOpen]);

  // Note: the dialog is intentionally NOT closed on `user` changes. Sign-up and
  // email sign-in with a pending Google link need to show their own result
  // states, so closing is decided explicitly by each success branch below.

  const handleBackdropClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) {
      closeAuthDialog();
    }
  };

  const handleCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    closeAuthDialog();
  };

  const resetFieldErrors = () => {
    setEmailError(null);
    setPasswordError(null);
    setFormError(null);
  };

  const handleGoogle = async () => {
    resetFieldErrors();
    setNotice(null);
    setSubmitting(true);
    const result = await signInWithGoogle();
    setSubmitting(false);
    if (result.ok) {
      // Google succeeded — the user is signed in, so close explicitly.
      closeAuthDialog();
      return;
    }
    if (result.code === 'auth/redirecting-to-localhost') {
      // The page is navigating away to the authorized localhost origin.
      return;
    }
    if (result.code === 'auth/account-exists-with-different-credential') {
      setFormError(null);
      // Prefill the email the Google credential belongs to so the user signs in
      // with the matching account (we validate the match again before linking).
      setMode('sign-in');
      setPendingGoogleEmail(result.email ?? null);
      if (result.email) {
        setEmail(result.email);
      }
      setNotice(accountExistsHint);
      return;
    }
    const message = describeAuthError(result.code, mode, pendingGoogleEmail);
    if (message) {
      setFormError(message);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetFieldErrors();
    setNotice(null);

    const emailCheck = validateEmail(email);
    const passwordCheck = validatePassword(password, mode === 'create-account');
    if (!emailCheck.valid) {
      setEmailError(emailCheck.error ?? null);
    }
    if (!passwordCheck.valid) {
      setPasswordError(passwordCheck.error ?? null);
    }
    if (!emailCheck.valid || !passwordCheck.valid) {
      return;
    }

    setSubmitting(true);
    const result =
      mode === 'create-account'
        ? await signUpWithEmail(email.trim(), password)
        : await signInWithEmail(email.trim(), password);
    setSubmitting(false);

    if (result.ok) {
      if (mode === 'create-account') {
        // Show a dedicated confirmation so the verification-email status can be
        // stated honestly before the user dismisses the dialog.
        setAccountCreatedEmailSent(result.emailVerificationSent === true);
        setView('account-created');
        return;
      }
      // Email sign-in (and any pending Google link) completed — close explicitly.
      closeAuthDialog();
      return;
    }

    // Any failure here — including a failed Google credential link, or a
    // refusal to create/sign in while a link is pending — keeps the dialog open
    // and surfaces the reason instead of closing silently.
    const message = describeAuthError(result.code, mode, pendingGoogleEmail);
    if (message) {
      setFormError(message);
    }
  };

  const handleResetSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetFieldErrors();
    setNotice(null);

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setEmailError(emailCheck.error ?? null);
      return;
    }

    setSubmitting(true);
    const result = await sendPasswordReset(email.trim());
    setSubmitting(false);

    if (!result.ok) {
      const message = describeAuthError(result.code, mode);
      if (message) {
        setFormError(message);
      }
      return;
    }

    // Always show success regardless of whether the address exists, so account
    // existence can't be probed from this screen.
    setView('reset-sent');
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    resetFieldErrors();
    setNotice(null);
  };

  const goToReset = () => {
    resetFieldErrors();
    setNotice(null);
    setView('reset');
  };

  const backToSignIn = () => {
    resetFieldErrors();
    setNotice(null);
    setView('password');
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none border-0 bg-transparent p-0 text-left backdrop:bg-slate-900/50 backdrop:backdrop-blur-sm open:flex open:items-end open:justify-center sm:inset-auto sm:left-1/2 sm:top-1/2 sm:h-auto sm:w-auto sm:-translate-x-1/2 sm:-translate-y-1/2 sm:open:items-center"
    >
      <div className="flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white text-slate-900 shadow-xl sm:max-h-[85dvh] sm:w-[26rem] sm:rounded-2xl">
        {/* Purely decorative bottom-sheet grab handle; mobile only. */}
        <div aria-hidden="true" className="flex shrink-0 justify-center pt-2 sm:hidden">
          <span className="h-1 w-9 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-slate-900">
              {view === 'reset'
                ? 'Reset your password'
                : view === 'reset-sent'
                  ? 'Check your email'
                  : view === 'account-created'
                    ? "You're all set"
                    : mode === 'create-account'
                      ? 'Create your account'
                      : 'Sign in to Translator Max'}
            </h2>
            <p id={descriptionId} className="mt-1 text-sm text-slate-600">
              {view === 'reset'
                ? "Enter your email and we'll send a reset link."
                : view === 'reset-sent'
                  ? 'If an account exists for this address, a reset link is on its way.'
                  : view === 'account-created'
                    ? "Your account is ready — you're signed in."
                    : mode === 'create-account'
                      ? 'Use Google, or create an account with your email.'
                      : 'Continue with Google, or use your email and password.'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthDialog}
            aria-label="Close sign-in dialog"
            className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 sm:-mr-1 sm:-mt-1 sm:h-8 sm:w-8"
          >
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M5 5l10 10M15 5L5 15"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {/* Scrollable body: keeps actions reachable on short/mobile viewports */}
        <div className="overflow-y-auto px-5 py-4">
          {view === 'account-created' ? (
            <div className="space-y-4" aria-live="polite">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
                <p className="font-medium">Account created</p>
                <p className="mt-1">
                  {accountCreatedEmailSent
                    ? `We sent a verification email to ${email.trim()}. You can verify any time — you can keep using Translator Max right away.`
                    : `We couldn't send the verification email just now. You can request it again from your profile page. You can keep using Translator Max right away.`}
                </p>
              </div>
              <button type="button" className={primaryButton} onClick={closeAuthDialog}>
                Continue
              </button>
            </div>
          ) : view === 'reset-sent' ? (
            <div className="space-y-4" aria-live="polite">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
                <p className="font-medium">Check your email</p>
                <p className="mt-1">
                  If an account exists for{' '}
                  <span className="font-medium">{email.trim()}</span>, a reset link is on its
                  way. Follow it to choose a new password.
                </p>
              </div>
              <button type="button" className={outlineButton} onClick={backToSignIn}>
                Back to sign in
              </button>
            </div>
          ) : view === 'reset' ? (
            <form className="space-y-4" onSubmit={handleResetSubmit} noValidate>
              <div>
                <label htmlFor={emailInputId} className="block text-sm font-medium text-slate-800">
                  Email
                </label>
                <input
                  ref={emailInputRef}
                  id={emailInputId}
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setEmailError(null);
                    setFormError(null);
                  }}
                  aria-invalid={emailError ? true : undefined}
                  aria-describedby={emailError ? emailErrorId : undefined}
                  className={`${inputBase} ${emailError ? 'border-red-400' : 'border-slate-300'}`}
                  placeholder="you@example.com"
                />
                {emailError ? (
                  <p id={emailErrorId} className="mt-1.5 text-sm text-red-600">
                    {emailError}
                  </p>
                ) : null}
              </div>

              <div aria-live="polite">
                {formError ? (
                  <p id={formErrorId} className="text-sm text-red-600" role="alert">
                    {formError}
                  </p>
                ) : null}
              </div>

              <button type="submit" className={primaryButton} disabled={submitting}>
                {submitting ? 'Sending…' : 'Send reset link'}
              </button>
              <button
                type="button"
                onClick={backToSignIn}
                className={`w-full px-3 py-2 text-sm ${textButton}`}
              >
                Back to sign in
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Google-first primary action */}
              <button
                type="button"
                className={outlineButton}
                onClick={handleGoogle}
                disabled={submitting || loading}
              >
                <GoogleIcon />
                <span>Continue with Google</span>
              </button>

              <div className="flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-slate-200" />
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  or
                </span>
                <span className="h-px flex-1 bg-slate-200" />
              </div>

              {/* Email / password secondary path */}
              <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                <div>
                  <label htmlFor={emailInputId} className="block text-sm font-medium text-slate-800">
                    Email
                  </label>
                  <input
                    ref={emailInputRef}
                    id={emailInputId}
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setEmailError(null);
                      setFormError(null);
                    }}
                    aria-invalid={emailError ? true : undefined}
                    aria-describedby={emailError ? emailErrorId : undefined}
                    className={`${inputBase} ${emailError ? 'border-red-400' : 'border-slate-300'}`}
                    placeholder="you@example.com"
                  />
                  {emailError ? (
                    <p id={emailErrorId} className="mt-1.5 text-sm text-red-600">
                      {emailError}
                    </p>
                  ) : null}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={passwordInputId}
                      className="block text-sm font-medium text-slate-800"
                    >
                      Password
                    </label>
                    {mode === 'sign-in' ? (
                      <button type="button" onClick={goToReset} className={`text-sm ${textButton}`}>
                        Forgot password?
                      </button>
                    ) : null}
                  </div>
                  <input
                    id={passwordInputId}
                    name="password"
                    type="password"
                    autoComplete={mode === 'create-account' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setPasswordError(null);
                      setFormError(null);
                    }}
                    aria-invalid={passwordError ? true : undefined}
                    aria-describedby={passwordError ? passwordErrorId : undefined}
                    className={`${inputBase} ${passwordError ? 'border-red-400' : 'border-slate-300'}`}
                    placeholder={
                      mode === 'create-account'
                        ? `At least ${MIN_PASSWORD_LENGTH} characters`
                        : 'Your password'
                    }
                  />
                  {passwordError ? (
                    <p id={passwordErrorId} className="mt-1.5 text-sm text-red-600">
                      {passwordError}
                    </p>
                  ) : mode === 'create-account' ? (
                    <p className="mt-1.5 text-xs text-slate-500">
                      At least {MIN_PASSWORD_LENGTH} characters.
                    </p>
                  ) : null}
                </div>

                {/* Live region for notices + form-level errors */}
                <div aria-live="polite">
                  {notice ? (
                    <p id={noticeId} className="rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-900">
                      {notice}
                    </p>
                  ) : null}
                  {formError ? (
                    <p id={formErrorId} className="text-sm text-red-600" role="alert">
                      {formError}
                    </p>
                  ) : null}
                </div>

                <button type="submit" className={primaryButton} disabled={submitting}>
                  {submitting
                    ? mode === 'create-account'
                      ? 'Creating account…'
                      : 'Signing in…'
                    : mode === 'create-account'
                      ? 'Create account'
                      : 'Sign in'}
                </button>
              </form>

              <p className="text-center text-sm text-slate-600">
                {mode === 'create-account' ? (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('sign-in')}
                      className={textButton}
                    >
                      Sign in
                    </button>
                  </>
                ) : (
                  <>
                    New to Translator Max?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('create-account')}
                      className={textButton}
                    >
                      Create an account
                    </button>
                  </>
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

export default AuthDialog;
