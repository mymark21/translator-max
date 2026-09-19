'use client';

import React from 'react';
import { LogIn } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface LoginButtonProps {
  className?: string;
  label?: string;
}

const LoginButton: React.FC<LoginButtonProps> = ({ className, label }) => {
  const { openAuthDialog, loading } = useAuth();

  const baseClasses =
    'flex items-center bg-white text-gray-800 px-4 py-2 rounded-md hover:bg-gray-100 font-medium transition-colors shadow-sm disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <button
      type="button"
      onClick={openAuthDialog}
      disabled={loading}
      className={className ? `${baseClasses} ${className}` : baseClasses}
    >
      <LogIn className="mr-2 h-4 w-4" aria-hidden="true" />
      {label ?? 'Sign in'}
    </button>
  );
};

export default LoginButton;
