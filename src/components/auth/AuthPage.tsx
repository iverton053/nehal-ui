import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AuthLayout from './AuthLayout';
import LoginForm from './LoginForm';
import SignupForm from './SignupForm';
import ForgotPasswordForm from './ForgotPasswordForm';

type AuthMode = 'login' | 'signup' | 'forgot_password';

const AuthPage: React.FC = () => {
  const [authMode, setAuthMode] = useState<AuthMode>('login');

  const switchToSignup = () => setAuthMode('signup');
  const switchToLogin = () => setAuthMode('login');
  const switchToForgotPassword = () => setAuthMode('forgot_password');

  const authConfig = {
    login: {
      title: 'Welcome Back',
      subtitle: 'Sign in to access your premium dashboard',
      component: <LoginForm onSwitchToSignup={switchToSignup} onSwitchToForgotPassword={switchToForgotPassword} />,
    },
    signup: {
      title: 'Create Account',
      subtitle: 'Join Iverton AI and unlock premium features',
      component: <SignupForm onSwitchToLogin={switchToLogin} />,
    },
    forgot_password: {
      title: 'Forgot Password',
      subtitle: 'Reset your account password',
      component: <ForgotPasswordForm onSwitchToLogin={switchToLogin} />,
    },
  };

  const currentConfig = authConfig[authMode];

  const getAnimationDirection = () => {
    if (authMode === 'signup') return 20;
    if (authMode === 'forgot_password') return -20;
    return -20;
  };

  return (
    <AuthLayout
      title={currentConfig.title}
      subtitle={currentConfig.subtitle}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={authMode}
          initial={{ opacity: 0, x: getAnimationDirection() }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -getAnimationDirection() }}
          transition={{ duration: 0.3 }}
        >
          {currentConfig.component}
        </motion.div>
      </AnimatePresence>
    </AuthLayout>
  );
};

export default AuthPage;
