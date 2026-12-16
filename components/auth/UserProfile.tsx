'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '../../contexts/AuthContext';
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  LogOut,
  RefreshCw,
  Send,
  User,
} from 'lucide-react';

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

  const friendlyName = user.displayName || user.email?.split('@')[0] || 'User';
  const initial = (user.email?.[0] || user.displayName?.[0] || 'U').toUpperCase();

  const Avatar = ({ size }: { size: 'sm' | 'md' }) => {
    const box = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
    const text = size === 'sm' ? 'text-xs' : 'text-sm';
    return (
      <span className={`relative inline-flex shrink-0 ${box}`}>
        {user.photoURL ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.photoURL}
            alt=""
            className={`${box} rounded-full object-cover`}
            referrerPolicy="no-referrer"
          />
        ) : (
          <span
            className={`${box} ${text} flex items-center justify-center rounded-full bg-indigo-600 font-semibold text-white`}
          >
            {initial}
          </span>
        )}
        {!isVerifiedUser && (
          <span
            className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-amber-400 ring-2 ring-white rounded-full"
            aria-label="Email unverified"
          />
        )}
      </span>
    );
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={toggleDropdown}
        className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-100/90 hover:bg-slate-200/80 border border-slate-200/80 text-slate-800 transition-all focus:outline-none shadow-sm"
      >
        <Avatar size="sm" />
        <span className="max-w-[5.5rem] truncate text-xs font-medium text-slate-700">
          {friendlyName}
        </span>
        <ChevronDown size={12} className="text-slate-500" aria-hidden="true" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200/80 shadow-[0_12px_36px_-4px_rgba(15,23,42,0.12)] p-1 z-50">
          <div className="px-4 py-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <Avatar size="md" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-slate-900">{friendlyName}</p>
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
                <p className="mt-0.5 truncate text-xs text-slate-500">{user.email}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {isVerifiedUser ? 'Verified member' : 'Unverified (guest permissions)'}
                </p>
              </div>
            </div>
          </div>

          {!isVerifiedUser && (
            <div className="border-b border-slate-100 px-4 py-3">
              <button
                type="button"
                onClick={handleCheckStatus}
                disabled={checking}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  size={14}
                  className={checking ? 'animate-spin' : undefined}
                  aria-hidden="true"
                />
                {checking ? 'Checking…' : 'Check Verification'}
              </button>

              <button
                type="button"
                onClick={handleResend}
                disabled={resendCooldown > 0 || resending}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send size={14} aria-hidden="true" />
                {resending
                  ? 'Sending…'
                  : resendCooldown > 0
                    ? `Resend Verification Email (${resendCooldown}s)`
                    : 'Resend Verification Email'}
              </button>

              {checkMessage ? (
                <p
                  className={
                    checkSucceeded
                      ? 'mt-2 flex items-start gap-1 text-xs text-green-700'
                      : 'mt-2 text-xs text-amber-700'
                  }
                >
                  {checkSucceeded && (
                    <CheckCircle2 size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
                  )}
                  {checkMessage}
                </p>
              ) : null}
              {resendMessage ? <p className="mt-2 text-xs text-slate-500">{resendMessage}</p> : null}
            </div>
          )}

          <Link
            href="/profile"
            onClick={() => setIsOpen(false)}
            className="flex items-center w-full px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
          >
            <User size={16} className="mr-2" />
            My Profile
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex items-center w-full px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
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
