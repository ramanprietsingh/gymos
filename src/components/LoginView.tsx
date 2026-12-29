import React, { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Building2,
  Cloud,
  CreditCard,
  Dumbbell,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { ONBOARDING_DRAFT_KEY } from './OnboardingView.tsx';
import {
  isValidTenDigitPhone,
  PHONE_VALIDATION_MESSAGE,
  sanitizePhoneInput,
} from '../utils/phone.ts';
import {
  GymNetworkMapCanvas,
  type NetworkFocusMode,
} from './GymNetworkMapCanvas.tsx';
import { PricingModal } from './PricingModal.tsx';
import { LegalModal, type LegalTab } from './LegalModal.tsx';

interface LoginViewProps {
  onReturnToConsole?: () => void;
}

const REMEMBER_STORAGE_KEY = 'gymos_login_remember_v1';

export function LoginView({ onReturnToConsole }: LoginViewProps) {
  const {
    trustedUser,
    signInWithGoogle,
    signInWithEmail,
    sendPasswordReset,
    sessionError,
    locale,
    setLocale,
  } = useAuth();

  const t = TRANSLATIONS[locale];

  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [activeFocus, setActiveFocus] = useState<NetworkFocusMode>('cloud');

  // Saved non-secret convenience fields (companyCode & email only; never password)
  const [companyCode, setCompanyCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      const saved = window.localStorage.getItem(REMEMBER_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { companyCode?: string };
        if (parsed.companyCode) return parsed.companyCode;
      }
    } catch {
      // ignore parse failure
    }
    return '';
  });
  const [email, setEmail] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      const saved = window.localStorage.getItem(REMEMBER_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { email?: string };
        if (parsed.email) return parsed.email;
      }
    } catch {
      // ignore parse failure
    }
    return '';
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.localStorage.getItem(REMEMBER_STORAGE_KEY));
  });

  // Registration form fields (pre-populates OnboardingView after Google Sign-In)
  const [regGymName, setRegGymName] = useState('');
  const [regBranchCode, setRegBranchCode] = useState('MAIN-01');
  const [regCity, setRegCity] = useState('');
  const [regState, setRegState] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [selectedPlanNote, setSelectedPlanNote] = useState<string | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  const [signingIn, setSigningIn] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [pricingOpen, setPricingOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (rememberMe && (companyCode.trim() || email.trim())) {
      window.localStorage.setItem(
        REMEMBER_STORAGE_KEY,
        JSON.stringify({
          companyCode: companyCode.trim(),
          email: email.trim(),
        })
      );
    } else if (!rememberMe) {
      window.localStorage.removeItem(REMEMBER_STORAGE_KEY);
    }
  }, [rememberMe, companyCode, email]);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setLocalError(null);
    setStatusNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Sign-in was cancelled or failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleCredentialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setStatusNotice(null);
    if (!email.trim() || !password) {
      setLocalError('Please enter your email address and password, or use Continue with Google.');
      return;
    }
    setSigningIn(true);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to sign in with credentials.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleForgotPassword = async () => {
    setLocalError(null);
    setStatusNotice(null);
    if (!email.trim() || !email.includes('@')) {
      setLocalError('Enter your registered email address first, then click Forgot Password.');
      return;
    }
    setSigningIn(true);
    try {
      await sendPasswordReset(email);
      setStatusNotice(`Password reset instructions sent to ${email.trim()}.`);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to send password reset email.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setStatusNotice(null);
    if (regGymName.trim().length < 2 || regCity.trim().length < 1) {
      setLocalError('Please enter your gym name and city to continue.');
      return;
    }
    if (!isValidTenDigitPhone(regPhone)) {
      setLocalError(PHONE_VALIDATION_MESSAGE);
      return;
    }
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(
        ONBOARDING_DRAFT_KEY,
        JSON.stringify({
          gymName: regGymName.trim(),
          branchName: `${regCity.trim()} Main Branch`,
          branchCode: regBranchCode.trim().toUpperCase() || 'MAIN-01',
          city: regCity.trim(),
          state: regState.trim() || 'India',
          phone: regPhone.trim(),
          requestedPlanId: selectedPlanId || 'plan_trial_14d',
          requestedPlanName: selectedPlanNote || '14-Day Free Trial',
        })
      );
    }
    await handleGoogleSignIn();
  };

  const errorMessage = localError || sessionError;

  return (
    <MotionConfig>
      <div className="min-h-screen flex flex-col bg-[#eef5fd] text-slate-900">
        {/* Clean 3-Zone Top Bar */}
        <header className="relative z-20 w-full bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Brand wordmark + Akaal Innovations logo */}
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                setAuthTab('login');
              }}
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
            >
              <img
                src="/assets/aistudio/logo_635a9338.png"
                alt="Akaal Innovations"
                className="h-8 w-auto object-contain"
              />
              <span className="font-display text-lg font-bold tracking-tight text-slate-900">
                GymOS
              </span>
            </a>

            {/* Zone 2: Single-line text navigation links */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            >
              <button
                type="button"
                onClick={() => setPricingOpen(true)}
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Pricing Plans
              </button>
              <button
                type="button"
                onClick={() => setLegalTab('about')}
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => setLegalTab('support')}
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Support
              </button>
            </nav>

            {/* Zone 3: Single primary action */}
            <div className="flex items-center shrink-0">
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setPricingOpen(true)}
                className="h-10 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
              >
                <span>View Pricing Plans</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </motion.button>
            </div>
          </div>
        </header>

        {/* Main Interactive World Map Command Stage */}
        <main className="relative flex-1 flex flex-col items-center justify-between px-4 sm:px-8 py-6 sm:py-8 overflow-hidden">
          {/* Interactive Animated Gym Arena Backdrop */}
          <GymNetworkMapCanvas activeFocus={activeFocus} />

          {/* Centered Title Lockup matching reference aesthetic */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 text-center max-w-3xl mx-auto mb-5"
          >
            <h1
              className="font-display font-bold tracking-tight text-slate-900 text-balance leading-tight"
              style={{ fontSize: 'clamp(1.5rem, 2.7vw, 2.35rem)' }}
            >
              GymOS <span className="text-sky-600">Cloud</span> Gym Operating System
            </h1>
            <div className="mt-1.5 flex items-center justify-center gap-3">
              <span className="h-px w-12 bg-linear-to-r from-transparent to-red-500/70" />
              <span className="text-xs sm:text-sm font-medium text-slate-700">
                By Akaal Innovations
              </span>
              <span className="h-px w-12 bg-linear-to-l from-transparent to-blue-600/70" />
            </div>
          </motion.div>

          {/* Centered Sign-In & Registration Command Card */}
          <motion.section
            aria-label="GymOS Portal Access"
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[440px] bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-2xl shadow-blue-950/15"
          >
            {/* Card Header */}
            <div className="flex items-start justify-between gap-3 mb-5">
              <div className="flex items-center gap-3">
                <motion.div
                  animate={{ rotate: authTab === 'register' ? 180 : 0 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                  className="w-11 h-11 rounded-xl bg-linear-to-br from-blue-600 to-blue-800 text-white flex items-center justify-center shadow-sm shrink-0"
                >
                  <Dumbbell className="w-5 h-5" />
                </motion.div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 leading-tight">
                    {authTab === 'login' ? t.signInHeading : 'Register Your Gym'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {authTab === 'login'
                      ? 'Enter Gym Code & credentials or sign in with Google.'
                      : 'Submit your details to request plan activation.'}
                  </p>
                </div>
              </div>

              <div
                className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg text-[11px] shrink-0"
                role="group"
                aria-label={t.languageLabel}
              >
                <button
                  type="button"
                  onClick={() => setLocale('en')}
                  className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    locale === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLocale('hi')}
                  className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    locale === 'hi' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  हिं
                </button>
              </div>
            </div>

            {/* Animated Segmented Mode Switcher (User Login / Registration) */}
            <div
              className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl mb-5 border border-slate-200/60"
              role="tablist"
              aria-label="Portal Access Mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'login'}
                onClick={() => {
                  setAuthTab('login');
                  setLocalError(null);
                  setStatusNotice(null);
                }}
                className={`relative h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  authTab === 'login' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {authTab === 'login' && (
                  <motion.span
                    layoutId="authModePill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-blue-700 shadow-xs"
                  />
                )}
                <LogIn className="w-3.5 h-3.5 relative z-10 shrink-0" />
                <span className="relative z-10">User Login</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'register'}
                onClick={() => {
                  setAuthTab('register');
                  setLocalError(null);
                  setStatusNotice(null);
                }}
                className={`relative h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  authTab === 'register' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {authTab === 'register' && (
                  <motion.span
                    layoutId="authModePill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-blue-700 shadow-xs"
                  />
                )}
                <UserPlus className="w-3.5 h-3.5 relative z-10 shrink-0" />
                <span className="relative z-10">Registration</span>
              </button>
            </div>

            {trustedUser && onReturnToConsole && (
              <div className="mb-4 p-3 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-between gap-2 text-xs">
                <span className="text-blue-900 truncate">
                  Active session: <strong>{trustedUser.email}</strong>
                </span>
                <button
                  type="button"
                  onClick={onReturnToConsole}
                  className="px-2.5 py-1 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Console
                </button>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed"
              >
                {errorMessage}
              </div>
            )}

            {statusNotice && (
              <div
                role="status"
                className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 leading-relaxed"
              >
                {statusNotice}
              </div>
            )}

            <AnimatePresence mode="wait">
              {authTab === 'login' ? (
                <motion.form
                  key="login-panel"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  onSubmit={handleCredentialSubmit}
                  className="space-y-3.5"
                >
                  <div>
                    <label
                      htmlFor="gym-company-code"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Company / Gym Code
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="gym-company-code"
                        type="text"
                        value={companyCode}
                        onChange={(e) => setCompanyCode(e.target.value.toUpperCase())}
                        placeholder="e.g., HQ-3229 or BLR-IND"
                        className="w-full h-10 pl-9 pr-3 text-sm font-mono-tabular bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="login-username"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Username / Email
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-username"
                        type="email"
                        autoComplete="username"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="admin@yourgym.in"
                        className="w-full h-10 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full h-10 pl-9 pr-10 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                      />
                      <span>Remember me</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleForgotPassword()}
                      className="font-medium text-blue-700 hover:text-blue-800 hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>

                  <motion.button
                    type="submit"
                    disabled={signingIn}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.985 }}
                    className="w-full h-10 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
                  >
                    <span>{signingIn ? t.signingIn : 'Log In'}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </motion.button>

                  <div className="relative py-1 flex items-center">
                    <div className="flex-1 border-t border-slate-200" />
                    <span className="px-2.5 text-[11px] text-slate-400">or sign in instantly</span>
                    <div className="flex-1 border-t border-slate-200" />
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    <motion.button
                      type="button"
                      disabled={signingIn}
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.985 }}
                      onClick={() => void handleGoogleSignIn()}
                      className="w-full h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                      </svg>
                      <span>{t.signInWithGoogle}</span>
                    </motion.button>
                  </div>

                  <p className="text-center text-xs text-slate-500 pt-1">
                    New to GymOS?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('register');
                        setLocalError(null);
                      }}
                      className="font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      Register your gym
                    </button>
                  </p>
                </motion.form>
              ) : (
                <motion.form
                  key="register-panel"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  onSubmit={(e) => void handleRegisterSubmit(e)}
                  className="space-y-3"
                >
                  {selectedPlanNote && (
                    <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-800">
                      Selected plan: <strong>{selectedPlanNote}</strong> · Activated after owner approval
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="reg-gym-name"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Gym / Studio Name *
                    </label>
                    <input
                      id="reg-gym-name"
                      type="text"
                      required
                      minLength={2}
                      value={regGymName}
                      onChange={(e) => setRegGymName(e.target.value)}
                      placeholder="e.g., Akaal Iron Fitness Club"
                      className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-branch-code"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Branch Code *
                      </label>
                      <input
                        id="reg-branch-code"
                        type="text"
                        required
                        value={regBranchCode}
                        onChange={(e) => setRegBranchCode(e.target.value.toUpperCase())}
                        placeholder="MAIN-01"
                        className="w-full h-10 px-3 text-sm font-mono-tabular uppercase bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-city"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        City *
                      </label>
                      <input
                        id="reg-city"
                        type="text"
                        required
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value)}
                        placeholder="e.g., Chandigarh"
                        className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-state"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        State
                      </label>
                      <input
                        id="reg-state"
                        type="text"
                        value={regState}
                        onChange={(e) => setRegState(e.target.value)}
                        placeholder="e.g., Punjab"
                        className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="reg-phone"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Business Phone *
                        </label>
                        <span className={`text-[11px] tabular-nums ${regPhone.length === 10 ? 'text-emerald-600' : 'text-slate-400'}`}>
                          {regPhone.length}/10
                        </span>
                      </div>
                      <input
                        id="reg-phone"
                        type="tel"
                        inputMode="numeric"
                        required
                        minLength={10}
                        maxLength={10}
                        pattern="[0-9]{10}"
                        value={regPhone}
                        onChange={(e) => setRegPhone(sanitizePhoneInput(e.target.value))}
                        placeholder="9876543210"
                        className="w-full h-10 px-3 text-sm font-mono-tabular bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <motion.button
                    type="submit"
                    disabled={signingIn}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.985 }}
                    className="w-full h-10 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
                  >
                    <span>{signingIn ? t.signingIn : 'Continue with Google to Request Access'}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </motion.button>

                  <p className="text-center text-xs text-slate-500">
                    Already onboarded?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('login');
                        setLocalError(null);
                      }}
                      className="font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      Sign in here
                    </button>
                  </p>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.section>

          {/* Bottom Capability Switcher Strip */}
          <div
            className="relative z-10 mt-6 flex flex-wrap items-center justify-center gap-3 max-w-4xl mx-auto"
            role="group"
            aria-label="GymOS Core Capabilities"
          >
            {(
              [
                {
                  id: 'attendance' as const,
                  label: 'Biometric Member Attendance',
                  icon: Activity,
                  accentBg: 'bg-blue-600',
                },
                {
                  id: 'billing' as const,
                  label: 'Automated Billing & Renewals',
                  icon: CreditCard,
                  accentBg: 'bg-rose-600',
                },
                {
                  id: 'cloud' as const,
                  label: 'Centralized Multi-Branch Cloud',
                  icon: Cloud,
                  accentBg: 'bg-emerald-600',
                },
              ]
            ).map((item) => {
              const Icon = item.icon;
              const isActive = activeFocus === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setActiveFocus(item.id)}
                  className={`h-10 px-4 rounded-xl border text-xs font-medium inline-flex items-center gap-2.5 transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-white border-blue-600 text-slate-900 shadow-md shadow-blue-950/10'
                      : 'bg-white/90 border-slate-200/90 text-slate-700 hover:bg-white shadow-sm'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-lg ${item.accentBg} text-white flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span>{item.label}</span>
                </motion.button>
              );
            })}
          </div>
        </main>

        {/* Corporate Navy Footer matching reference aesthetic */}
        <footer className="relative z-20 bg-[#0b2249] text-slate-200 px-4 sm:px-8 py-3.5 text-xs border-t border-blue-900/50">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span>
                <strong className="text-white font-semibold">GymOS by Akaal Innovations</strong>
                {' · '}© 2026 Akaal Innovations India Pvt. Ltd. All Rights Reserved.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-slate-300">
              <button
                type="button"
                onClick={() => setLegalTab('about')}
                className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                About GymOS
              </button>
              <button
                type="button"
                onClick={() => setLegalTab('support')}
                className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                Contact Support
              </button>
              <button
                type="button"
                onClick={() => setLegalTab('terms')}
                className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                Terms of Service
              </button>
              <button
                type="button"
                onClick={() => setLegalTab('privacy')}
                className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                Privacy Policy
              </button>
            </div>
          </div>
        </footer>

        <PricingModal
          open={pricingOpen}
          onClose={() => setPricingOpen(false)}
          onSelectRegister={(planName, planId) => {
            setSelectedPlanNote(planName);
            setSelectedPlanId(planId);
            setAuthTab('register');
            setLocalError(null);
          }}
        />

        <LegalModal
          activeTab={legalTab}
          onClose={() => setLegalTab(null)}
          onSelectTab={setLegalTab}
        />
      </div>
    </MotionConfig>
  );
}
