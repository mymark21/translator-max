'use client';

import React from 'react';
import { LogIn } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui';

interface LoginButtonProps {
  className?: string;
  label?: string;
}

const LoginButton: React.FC<LoginButtonProps> = ({ className, label }) => {
  const { openAuthDialog, loading } = useAuth();

  return (
    <Button
      variant="dark"
      size="md"
      rounded="xl"
      onClick={openAuthDialog}
      disabled={loading}
      className={className}
    >
      <LogIn className="h-4 w-4" aria-hidden="true" />
      {label ?? 'Sign in'}
    </Button>
  );
};

export default LoginButton;
