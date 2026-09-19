'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { AlertTriangle, BadgeCheck, CheckCircle2, LogOut, RefreshCw, Send, User } from 'lucide-react';

const RESEND_COOLDOWN_SECONDS = 60;

const UserProfile: React.FC = () => {
  const { user, logout, isVerifiedUser, reloadUser, resendVerificationEmail, profileRevision } =
    useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState<string | null>(null);
  const [checkSucceeded, setCheckSucceeded] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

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
      setCheckMessage('Email verified — your full member benefits are now active.');
    } else {
      setCheckMessage("Still unverified. Open the link we emailed you, then try again.");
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

  // Drop transient feedback when the dropdown closes; profileRevision is read
  // below so the component re-renders when a reload flips the verified state.
  useEffect(() => {
    if (!isOpen) {
      setCheckMessage(null);
      setCheckSucceeded(false);
      setResendMessage(null);
    }
  }, [isOpen]);

  void profileRevision;

  if (!user) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={toggleDropdown}
        className={
          isVerifiedUser
            ? 'flex items-center gap-1.5 px-3 py-1 text-sm font-medium text-green-700 bg-white border-2 border-green-500 rounded-md hover:bg-green-50 focus:outline-none'
            : 'flex items-center gap-1.5 px-3 py-1 text-sm font-medium text-amber-700 bg-white border-2 border-amber-500 rounded-md hover:bg-amber-50 focus:outline-none'
        }
      >
        {!isVerifiedUser && <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />}
        <span className="max-w-[10rem] truncate">{user.displayName || user.email}</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 bg-white rounded-md shadow-lg py-1 z-10">
          <div className="px-4 py-2 border-b">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-gray-900 truncate">{user.displayName}</p>
              {isVerifiedUser ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                  <BadgeCheck size={12} aria-hidden="true" />
                  Verified
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                  <AlertTriangle size={12} aria-hidden="true" />
                  Unverified
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
            <p className="mt-1 text-xs text-gray-400">
              {isVerifiedUser ? 'Verified member' : 'Unverified (guest permissions)'}
            </p>
          </div>

          {!isVerifiedUser && (
            <div className="border-b px-4 py-3">
              <button
                type="button"
                onClick={handleCheckStatus}
                disabled={checking}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  size={14}
                  className={checking ? 'animate-spin' : undefined}
                  aria-hidden="true"
                />
                {checking ? 'Checking…' : 'Check status / I have verified'}
              </button>

              <button
                type="button"
                onClick={handleResend}
                disabled={resendCooldown > 0 || resending}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send size={14} aria-hidden="true" />
                {resending
                  ? 'Sending…'
                  : resendCooldown > 0
                    ? `Resend verification (${resendCooldown}s)`
                    : 'Resend verification'}
              </button>

              {checkMessage ? (
                <p
                  className={
                    checkSucceeded
                      ? 'mt-2 flex items-start gap-1 text-xs text-green-700'
                      : 'mt-2 text-xs text-amber-700'
                  }
                >
                  {checkSucceeded && <CheckCircle2 size={12} className="mt-0.5 shrink-0" aria-hidden="true" />}
                  {checkMessage}
                </p>
              ) : null}
              {resendMessage ? <p className="mt-2 text-xs text-gray-500">{resendMessage}</p> : null}
            </div>
          )}

          <a
            href="/profile"
            className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            <User size={16} className="mr-2" />
            My Profile
          </a>
          <button
            type="button"
            onClick={logout}
            className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            <LogOut size={16} className="mr-2" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
};

export default UserProfile;
