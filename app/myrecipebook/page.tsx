// app/myrecipebook/page.tsx
'use client';

import Link from 'next/link';
import type { CSSProperties, MouseEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from '../../lib/myrecipebook-auth';
import type { User } from '../../lib/myrecipebook-auth';

import { auth } from '../../lib/myrecipebook-auth';

type ActionToastVariant = 'module' | 'action';

type ActionToast = {
  id: number;
  label: string;
  message: string;
  variant: ActionToastVariant;
};

type ClickBurst = {
  id: number;
  x: number;
  y: number;
};

const STAFF_RECIPE_VIEWER_EMAIL =
  'forza.system101@gmail.com';

function isStaffRecipeViewerEmail(
  email: string | null | undefined,
) {
  return (
    email?.trim().toLowerCase() ===
    STAFF_RECIPE_VIEWER_EMAIL
  );
}

export default function MyRecipeBook() {
  const [password, setPassword] = useState('');
  const [accessGranted, setAccessGranted] = useState(false);
  const [gateStatus, setGateStatus] = useState<'idle' | 'error' | 'unlocking'>('idle');
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [actionToast, setActionToast] = useState<ActionToast | null>(null);
  const [clickBurst, setClickBurst] = useState<ClickBurst | null>(null);
  const gateTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const actionTimerRef = useRef<number | null>(null);
  const activeUserIdRef = useRef<string | null>(null);
  const router = useRouter();

  const correctPassword = 'TH9999';

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      const nextUserId = user?.uid ?? null;
      const nextIsStaffRecipeViewer =
        isStaffRecipeViewerEmail(user?.email);

      if (activeUserIdRef.current !== nextUserId) {
        setAccessGranted(!!nextUserId && sessionStorage.getItem('mrb-unlocked-user') === nextUserId);
        if (!nextUserId) sessionStorage.removeItem('mrb-unlocked-user');
        setPassword('');
        setGateStatus('idle');
      }

      activeUserIdRef.current = nextUserId;
      setAuthUser(user);
      setAuthReady(true);
      setAuthBusy(false);
      setAuthError('');

      if (user && nextIsStaffRecipeViewer) {
        setAccessGranted(false);
        setPassword('');
        setGateStatus('idle');
        router.replace('/myrecipebook/recipes');
      }
    });

    return unsubscribe;
  }, [router]);

  useEffect(() => {
    return () => {
      if (gateTimerRef.current) {
        window.clearTimeout(gateTimerRef.current);
      }
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (burstTimerRef.current) {
        window.clearTimeout(burstTimerRef.current);
      }
      if (actionTimerRef.current) {
        window.clearTimeout(actionTimerRef.current);
      }
    };
  }, []);

  const recipeSystemModules = [
    {
      id: 'raw-materials',
      href: '/myrecipebook/raw-materials',
      label: 'Raw Materials',
      desc: 'Masterlist for products, supplier details, UOM, and unit pricing.',
      meta: 'Masterlist',
      motion: 'gear',
      icon: '⚙️',
    },
    {
      id: 'recipe-cards',
      href: '/myrecipebook/recipes',
      label: 'Recipe Cards',
      desc: 'Recipe documentation, ingredients, image, waste %, and methods.',
      meta: 'Recipe Only',
      motion: 'chef',
      icon: '👨‍🍳',
    },
    {
      id: 'recipe-costing',
      href: '/myrecipebook/recipe-costing',
      label: 'Recipe Costing',
      desc: 'Cost calculation, target cost %, selling price, margin, and PDF export.',
      meta: 'Costing',
      motion: 'money',
      icon: '₱',
    },
  ];

  const isStaffRecipeViewer =
    isStaffRecipeViewerEmail(authUser?.email);

  const visibleRecipeSystemModules =
    isStaffRecipeViewer
      ? recipeSystemModules.filter(
          (module) =>
            module.id === 'recipe-cards',
        )
      : recipeSystemModules;

  function getPointerPosition(event: MouseEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX || rect.left + rect.width / 2;
    const y = event.clientY || rect.top + rect.height / 2;

    return { x, y };
  }

  function getToastMessage(variant: ActionToastVariant) {
    if (variant === 'module') return 'Opening management module...';
    return 'Action confirmed.';
  }

  function triggerClickFeedback(
    event: MouseEvent<HTMLElement>,
    label: string,
    variant: ActionToastVariant = 'action',
  ) {
    const { x, y } = getPointerPosition(event);
    const id = Date.now();

    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);

    setClickBurst({ id, x, y });
    setActionToast({
      id,
      label,
      variant,
      message: getToastMessage(variant),
    });

    burstTimerRef.current = window.setTimeout(() => {
      setClickBurst((current) => (current?.id === id ? null : current));
    }, 980);

    toastTimerRef.current = window.setTimeout(() => {
      setActionToast((current) => (current?.id === id ? null : current));
    }, 1550);
  }

  function runAnimatedAction(
    event: MouseEvent<HTMLElement>,
    label: string,
    variant: ActionToastVariant,
    action: () => void,
    delay = 360,
  ) {
    triggerClickFeedback(event, label, variant);

    if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current);

    actionTimerRef.current = window.setTimeout(() => {
      action();
    }, delay);
  }

  function openAnimatedLink(
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
    label: string,
  ) {
    event.preventDefault();

    if (
      isStaffRecipeViewer &&
      href !== '/myrecipebook/recipes'
    ) {
      router.replace('/myrecipebook/recipes');
      return;
    }

    runAnimatedAction(event, label, 'module', () => router.push(href), 520);
  }

  function renderActionFeedback() {
    return (
      <>
        {clickBurst && (
          <div
            key={`burst-${clickBurst.id}`}
            className="recipe-click-fireworks"
            style={
              {
                '--burst-x': `${clickBurst.x}px`,
                '--burst-y': `${clickBurst.y}px`,
              } as CSSProperties
            }
            aria-hidden="true"
          >
            {Array.from({ length: 18 }).map((_, index) => (
              <span
                key={`${clickBurst.id}-${index}`}
                style={{ '--i': index } as CSSProperties}
              />
            ))}
          </div>
        )}

        {actionToast && (
          <div
            key={`toast-${actionToast.id}`}
            className={`recipe-action-toast recipe-action-toast--${actionToast.variant}`}
            role="status"
          >
            <div className="recipe-action-toast__fireworks" aria-hidden="true">
              {Array.from({ length: 18 }).map((_, index) => (
                <span
                  key={`${actionToast.id}-toast-${index}`}
                  style={{ '--i': index } as CSSProperties}
                />
              ))}
            </div>

            <div className="recipe-action-toast__icon" aria-hidden="true">
              {actionToast.variant === 'module' ? '✦' : '✓'}
            </div>

            <div className="recipe-action-toast__copy">
              <strong>{actionToast.label}</strong>
              <p>{actionToast.message}</p>
            </div>
          </div>
        )}
      </>
    );
  }

  async function handleGoogleSignIn() {
    if (authBusy) return;

    setAuthBusy(true);
    setAuthError('');

    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      const errorCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code || '')
          : '';

      if (errorCode === 'auth/popup-closed-by-user') {
        setAuthError('Google sign-in was cancelled.');
      } else if (errorCode === 'auth/popup-blocked') {
        setAuthError('Your browser blocked the Google sign-in popup. Please allow popups and try again.');
      } else if (errorCode === 'auth/operation-not-allowed') {
        setAuthError('Google sign-in is not enabled yet in authentication.');
      } else {
        setAuthError('Unable to sign in with Google. Please try again.');
      }

      setAuthBusy(false);
    }
  }

  async function handleGoogleSignOut() {
    if (authBusy) return;

    setAuthBusy(true);
    setAuthError('');

    try {
      await signOut(auth);
    } catch {
      setAuthError('Unable to sign out. Please try again.');
      setAuthBusy(false);
    }
  }

  function handleAccess() {
    if (!authReady || !authUser) {
      setAuthError('Sign in with Google before unlocking My Recipe Book.');
      return;
    }

    if (isStaffRecipeViewerEmail(authUser.email)) {
      setPassword('');
      setGateStatus('idle');
      router.replace('/myrecipebook/recipes');
      return;
    }

    if (gateTimerRef.current) {
      window.clearTimeout(gateTimerRef.current);
    }

    if (password.trim() === correctPassword) {
      setGateStatus('unlocking');

      gateTimerRef.current = window.setTimeout(() => {
        if (activeUserIdRef.current !== authUser.uid) return;
        sessionStorage.setItem('mrb-unlocked-user', authUser.uid);
        setAccessGranted(true);
      }, 950);
    } else {
      setGateStatus('error');
      setPassword('');

      gateTimerRef.current = window.setTimeout(() => {
        setGateStatus('idle');
      }, 900);
    }
  }

  if (!accessGranted) {
    return (
      <main className={`myrecipebook-auth myrecipebook-auth--${gateStatus}`}>
        <div className="recipe-vault-card" aria-live="polite">
          <div className="recipe-vault-glow" aria-hidden="true" />

          <div className="recipe-vault-lock" aria-hidden="true">
            <span className="recipe-vault-lock__shackle" />
            <span className="recipe-vault-lock__body">
              <span className="recipe-vault-lock__keyhole" />
            </span>
          </div>

          <p className="recipe-vault-eyebrow">Golden Recipe Vault</p>
          <h1 className="title myrecipebook-auth__title">My Recipe Book</h1>
          <p className="recipe-vault-subtitle">
            {isStaffRecipeViewer
              ? 'Staff Recipe Viewer detected. Opening your read-only recipe library.'
              : 'Protected culinary system. Sign in with Google, then enter your access password to open the dashboard.'}
          </p>

          <div className="recipe-vault-account">
            {!authReady ? (
              <div className="recipe-vault-account__status">
                Checking Google account...
              </div>
            ) : authUser ? (
              <>
                <div className="recipe-vault-account__identity">
                  <span>Signed in as</span>
                  <strong>{authUser.displayName || 'Google User'}</strong>
                  <small>{authUser.email || authUser.uid}</small>
                </div>

                <button
                  type="button"
                  className="recipe-vault-account__button recipe-vault-account__button--secondary"
                  onClick={handleGoogleSignOut}
                  disabled={authBusy || gateStatus === 'unlocking'}
                >
                  {authBusy ? 'Switching...' : 'Switch Google Account'}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="recipe-vault-account__button"
                onClick={handleGoogleSignIn}
                disabled={authBusy}
              >
                {authBusy ? 'Opening Google...' : 'Continue with Google'}
              </button>
            )}
          </div>

          {authError && (
            <p className="recipe-vault-message recipe-vault-message--error">
              {authError}
            </p>
          )}

          {isStaffRecipeViewer ? (
            <p className="recipe-vault-message recipe-vault-message--success">
              Staff access confirmed. Redirecting to read-only Recipe Cards...
            </p>
          ) : (
            <>
              <input
                type="password"
                placeholder={authUser ? 'Enter Password' : 'Sign in with Google first'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (gateStatus === 'error') setGateStatus('idle');
                  if (authError) setAuthError('');
                }}
                onKeyDown={(e) => {
                  if (
                    e.key === 'Enter' &&
                    gateStatus !== 'unlocking' &&
                    authReady &&
                    authUser
                  ) {
                    handleAccess();
                  }
                }}
                className="myrecipebook-auth__input"
                disabled={!authReady || !authUser || authBusy || gateStatus === 'unlocking'}
                aria-invalid={gateStatus === 'error'}
              />

              {gateStatus === 'error' && (
                <p className="recipe-vault-message recipe-vault-message--error">
                  Incorrect password. Please try again.
                </p>
              )}

              {gateStatus === 'unlocking' && (
                <p className="recipe-vault-message recipe-vault-message--success">
                  Access granted. Opening your recipe vault.
                </p>
              )}

              <button
                type="button"
                onClick={handleAccess}
                className="btn myrecipebook-auth__btn recipe-animated-control recipe-animated-control--unlock"
                disabled={!authReady || !authUser || authBusy || gateStatus === 'unlocking'}
              >
                <span className="recipe-live-badge recipe-live-badge--unlock" aria-hidden="true">🔓</span>
                <span>{gateStatus === 'unlocking' ? 'Unlocking...' : 'Unlock My Recipe Book'}</span>
                <span className="recipe-live-arrow" aria-hidden="true">→</span>
              </button>
            </>
          )}
        </div>

        <style jsx global>{`
          .myrecipebook-auth {
            min-height: 100vh;
            display: grid;
            place-items: center;
            padding: 22px;
            position: relative;
            overflow: hidden;
            background:
              radial-gradient(circle at 20% 10%, rgba(240, 185, 74, 0.2), transparent 34%),
              radial-gradient(circle at 82% 18%, rgba(255, 200, 90, 0.16), transparent 30%),
              linear-gradient(135deg, #090909, #171d1f 52%, #2b2112);
          }

          .myrecipebook-auth::before {
            content: '';
            position: absolute;
            inset: -30%;
            background:
              linear-gradient(115deg, transparent 35%, rgba(214, 161, 58, 0.1), transparent 65%),
              repeating-linear-gradient(
                90deg,
                rgba(255, 255, 255, 0.025) 0,
                rgba(255, 255, 255, 0.025) 1px,
                transparent 1px,
                transparent 72px
              );
            animation: vaultBackdropMove 16s linear infinite;
            pointer-events: none;
          }

          .recipe-vault-card {
            width: min(460px, 100%);
            position: relative;
            z-index: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
            padding: clamp(26px, 5vw, 42px);
            border-radius: 34px;
            border: 1px solid rgba(214, 161, 58, 0.28);
            background:
              radial-gradient(circle at 50% 0%, rgba(240, 185, 74, 0.18), transparent 42%),
              rgba(255, 255, 255, 0.92);
            box-shadow:
              0 34px 100px rgba(0, 0, 0, 0.38),
              inset 0 1px 0 rgba(255, 255, 255, 0.8);
            backdrop-filter: blur(18px);
            overflow: hidden;
            animation: vaultCardEnter 560ms cubic-bezier(0.22, 1, 0.36, 1) both;
          }

          .recipe-vault-card::after {
            content: '';
            position: absolute;
            inset: auto 24px 20px 24px;
            height: 1px;
            background: linear-gradient(90deg, transparent, rgba(214, 161, 58, 0.46), transparent);
          }

          .recipe-vault-glow {
            position: absolute;
            inset: -45%;
            background: conic-gradient(
              from 180deg,
              transparent,
              rgba(214, 161, 58, 0.12),
              rgba(255, 200, 90, 0.22),
              transparent,
              rgba(214, 161, 58, 0.12),
              transparent
            );
            opacity: 0.72;
            animation: vaultGlowSpin 18s linear infinite;
            pointer-events: none;
          }

          .recipe-vault-lock {
            width: 92px;
            height: 92px;
            position: relative;
            z-index: 1;
            margin-bottom: 18px;
            display: grid;
            place-items: end center;
            filter: drop-shadow(0 16px 26px rgba(214, 161, 58, 0.28));
          }

          .recipe-vault-lock__shackle {
            position: absolute;
            top: 5px;
            left: 50%;
            width: 48px;
            height: 46px;
            border: 8px solid #d6a13a;
            border-bottom: 0;
            border-radius: 28px 28px 0 0;
            transform: translateX(-50%);
            transform-origin: 12px 42px;
            transition:
              transform 480ms cubic-bezier(0.22, 1, 0.36, 1),
              border-color 220ms ease;
          }

          .recipe-vault-lock__body {
            width: 66px;
            height: 54px;
            position: relative;
            display: grid;
            place-items: center;
            border-radius: 18px;
            background: linear-gradient(135deg, #f0b94a, #d6a13a 55%, #9b6a20);
            box-shadow:
              inset 0 2px 0 rgba(255, 255, 255, 0.42),
              0 18px 34px rgba(155, 106, 32, 0.32);
          }

          .recipe-vault-lock__keyhole {
            width: 12px;
            height: 22px;
            border-radius: 999px 999px 6px 6px;
            background: rgba(23, 29, 31, 0.82);
            position: relative;
          }

          .recipe-vault-lock__keyhole::after {
            content: '';
            position: absolute;
            left: 50%;
            bottom: -6px;
            width: 6px;
            height: 10px;
            border-radius: 999px;
            background: rgba(23, 29, 31, 0.82);
            transform: translateX(-50%);
          }

          .recipe-vault-eyebrow {
            position: relative;
            z-index: 1;
            margin: 0 0 10px;
            color: #9b6a20;
            font-size: 11px;
            font-weight: 950;
            letter-spacing: 0.18em;
            text-transform: uppercase;
          }

          .myrecipebook-auth__title {
            position: relative;
            z-index: 1;
            margin-bottom: 10px;
          }

          .recipe-vault-subtitle {
            position: relative;
            z-index: 1;
            max-width: 340px;
            margin: 0 0 20px;
            color: rgba(23, 29, 31, 0.64);
            font-size: 14px;
            line-height: 1.6;
            font-weight: 650;
          }

          .recipe-vault-account {
            width: 100%;
            position: relative;
            z-index: 1;
            display: grid;
            gap: 10px;
            margin-bottom: 14px;
          }

          .recipe-vault-account__status,
          .recipe-vault-account__identity {
            width: 100%;
            padding: 12px 14px;
            border-radius: 16px;
            border: 1px solid rgba(214, 161, 58, 0.22);
            background: rgba(255, 255, 255, 0.72);
            color: rgba(23, 29, 31, 0.66);
            font-size: 12px;
            font-weight: 750;
          }

          .recipe-vault-account__identity {
            display: grid;
            gap: 3px;
          }

          .recipe-vault-account__identity span {
            color: rgba(23, 29, 31, 0.5);
            font-size: 10px;
            font-weight: 900;
            letter-spacing: 0.1em;
            text-transform: uppercase;
          }

          .recipe-vault-account__identity strong {
            color: #171d1f;
            font-size: 14px;
            font-weight: 950;
          }

          .recipe-vault-account__identity small {
            color: rgba(23, 29, 31, 0.6);
            font-size: 11px;
            font-weight: 700;
            overflow-wrap: anywhere;
          }

          .recipe-vault-account__button {
            width: 100%;
            min-height: 48px;
            border: 1px solid rgba(214, 161, 58, 0.28);
            border-radius: 16px;
            color: #171d1f;
            background: linear-gradient(135deg, #f0b94a, #d6a13a);
            box-shadow: 0 12px 28px rgba(214, 161, 58, 0.2);
            cursor: pointer;
            font-size: 13px;
            font-weight: 950;
            transition:
              transform 160ms ease,
              box-shadow 160ms ease,
              opacity 160ms ease;
          }

          .recipe-vault-account__button--secondary {
            background: rgba(255, 255, 255, 0.86);
            box-shadow: none;
          }

          .recipe-vault-account__button:hover:not(:disabled) {
            transform: translateY(-2px);
            box-shadow: 0 16px 34px rgba(214, 161, 58, 0.26);
          }

          .recipe-vault-account__button:disabled {
            cursor: wait;
            opacity: 0.64;
          }

          .myrecipebook-auth__input {
            width: 100%;
            position: relative;
            z-index: 1;
            min-height: 52px;
            padding: 0 16px;
            border-radius: 16px;
            border: 1px solid rgba(214, 161, 58, 0.28);
            background: rgba(255, 255, 255, 0.88);
            color: #171d1f;
            font-size: 15px;
            font-weight: 750;
            text-align: center;
            outline: none;
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9);
            transition:
              border-color 180ms ease,
              box-shadow 180ms ease,
              transform 180ms ease;
          }

          .myrecipebook-auth__input:focus {
            border-color: rgba(214, 161, 58, 0.7);
            box-shadow:
              0 0 0 4px rgba(214, 161, 58, 0.14),
              inset 0 1px 0 rgba(255, 255, 255, 0.9);
          }

          .myrecipebook-auth__input:disabled {
            opacity: 0.78;
            cursor: not-allowed;
          }

          .recipe-vault-message {
            position: relative;
            z-index: 1;
            margin: 12px 0 0;
            font-size: 13px;
            font-weight: 850;
            line-height: 1.4;
          }

          .recipe-vault-message--error {
            color: #b42318;
          }

          .recipe-vault-message--success {
            color: #8a5a10;
          }

          .myrecipebook-auth__btn {
            position: relative;
            z-index: 1;
            margin-top: 16px;
            overflow: hidden;
            min-height: 54px;
            min-width: 250px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            transition:
              transform 160ms ease,
              box-shadow 160ms ease,
              filter 160ms ease;
          }

          .myrecipebook-auth__btn::before {
            content: '';
            position: absolute;
            inset: -60% auto -60% -80%;
            width: 54%;
            background: linear-gradient(
              115deg,
              transparent,
              rgba(255, 255, 255, 0.58),
              transparent
            );
            transform: rotate(12deg);
            opacity: 0;
            pointer-events: none;
            animation: vaultButtonSweepLoop 1.2s ease-in-out infinite;
          }

          .myrecipebook-auth__btn:hover:not(:disabled) {
            transform: translateY(-5px) scale(1.04);
            filter: saturate(1.14);
            box-shadow: 0 18px 42px rgba(214, 161, 58, 0.34);
          }

          .myrecipebook-auth__btn:active:not(:disabled) {
            transform: scale(0.94);
          }

          .myrecipebook-auth__btn:disabled {
            cursor: wait;
            opacity: 0.88;
          }

          .recipe-animated-control {
            animation: recipeButtonBounce 0.55s ease-in-out infinite;
          }

          .recipe-live-badge {
            position: relative;
            z-index: 2;
            width: 40px;
            height: 40px;
            display: grid;
            place-items: center;
            flex: 0 0 40px;
            border-radius: 999px;
            background:
              radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.92), transparent 44%),
              linear-gradient(135deg, rgba(240, 185, 74, 0.96), rgba(214, 161, 58, 0.88));
            border: 1px solid rgba(155, 106, 32, 0.24);
            box-shadow:
              0 12px 26px rgba(155, 106, 32, 0.26),
              inset 0 1px 0 rgba(255, 255, 255, 0.8);
            font-size: 22px;
            animation: recipeUnlockIconMove 0.28s ease-in-out infinite;
          }

          .recipe-live-arrow {
            position: relative;
            z-index: 2;
            display: inline-grid;
            place-items: center;
            width: 28px;
            height: 28px;
            border-radius: 999px;
            background: rgba(255, 255, 255, 0.7);
            animation: recipeArrowMove 0.32s ease-in-out infinite;
          }

          .myrecipebook-auth--error .recipe-vault-card {
            animation: vaultShake 520ms ease both;
          }

          .myrecipebook-auth--error .recipe-vault-lock {
            animation: vaultLockError 520ms ease both;
          }

          .myrecipebook-auth--error .myrecipebook-auth__input {
            border-color: rgba(180, 35, 24, 0.6);
            box-shadow: 0 0 0 4px rgba(180, 35, 24, 0.1);
          }

          .myrecipebook-auth--unlocking .recipe-vault-card {
            animation: vaultUnlockReveal 980ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
          }

          .myrecipebook-auth--unlocking .recipe-vault-lock__shackle {
            transform: translateX(-50%) rotate(-34deg) translate(-6px, -6px);
            border-color: #f0b94a;
          }

          .myrecipebook-auth--unlocking .recipe-vault-lock__body {
            animation: vaultLockOpenGlow 760ms ease forwards;
          }

          .myrecipebook-auth--unlocking .recipe-vault-glow {
            animation: vaultUnlockGlow 980ms ease forwards;
          }

          @keyframes vaultBackdropMove {
            to {
              transform: translate3d(72px, 0, 0);
            }
          }

          @keyframes vaultCardEnter {
            from {
              opacity: 0;
              transform: translateY(16px) scale(0.96);
            }
            to {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }

          @keyframes vaultGlowSpin {
            to {
              transform: rotate(360deg);
            }
          }

          @keyframes vaultButtonSweepLoop {
            0% {
              transform: translateX(0) rotate(12deg);
              opacity: 0;
            }
            18% {
              opacity: 0.72;
            }
            100% {
              transform: translateX(430%) rotate(12deg);
              opacity: 0;
            }
          }

          @keyframes vaultShake {
            0%,
            100% {
              transform: translateX(0);
            }
            18% {
              transform: translateX(-10px);
            }
            36% {
              transform: translateX(9px);
            }
            54% {
              transform: translateX(-6px);
            }
            72% {
              transform: translateX(5px);
            }
          }

          @keyframes vaultLockError {
            0%,
            100% {
              transform: rotate(0);
            }
            25% {
              transform: rotate(-5deg);
            }
            50% {
              transform: rotate(5deg);
            }
            75% {
              transform: rotate(-3deg);
            }
          }

          @keyframes vaultLockOpenGlow {
            0% {
              box-shadow:
                inset 0 2px 0 rgba(255, 255, 255, 0.42),
                0 18px 34px rgba(155, 106, 32, 0.32);
            }
            100% {
              box-shadow:
                inset 0 2px 0 rgba(255, 255, 255, 0.52),
                0 0 0 12px rgba(214, 161, 58, 0.1),
                0 0 48px rgba(255, 200, 90, 0.72);
            }
          }

          @keyframes vaultUnlockGlow {
            0% {
              opacity: 0.58;
              transform: scale(1) rotate(0deg);
            }
            58% {
              opacity: 1;
              transform: scale(1.2) rotate(160deg);
            }
            100% {
              opacity: 0;
              transform: scale(1.52) rotate(240deg);
            }
          }

          @keyframes vaultUnlockReveal {
            0% {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
            52% {
              opacity: 1;
              transform: translateY(-4px) scale(1.015);
              box-shadow:
                0 34px 100px rgba(0, 0, 0, 0.38),
                0 0 0 10px rgba(214, 161, 58, 0.08),
                0 0 70px rgba(255, 200, 90, 0.52);
            }
            100% {
              opacity: 0;
              transform: translateY(-18px) scale(1.04);
            }
          }

          @keyframes recipeButtonBounce {
            0%,
            100% {
              transform: translateY(0) scale(1);
            }
            50% {
              transform: translateY(-5px) scale(1.04);
            }
          }

          @keyframes recipeUnlockIconMove {
            0%,
            100% {
              transform: rotate(0deg) scale(1);
            }
            50% {
              transform: rotate(-10deg) scale(1.16);
            }
          }

          @keyframes recipeArrowMove {
            0%,
            100% {
              transform: translateX(0) scale(1);
            }
            50% {
              transform: translateX(7px) scale(1.14);
            }
          }

          @media (max-width: 520px) {
            .recipe-vault-card {
              border-radius: 28px;
            }

            .recipe-vault-lock {
              width: 78px;
              height: 78px;
            }

            .recipe-vault-lock__body {
              width: 58px;
              height: 48px;
            }

            .recipe-vault-lock__shackle {
              width: 42px;
              height: 40px;
              border-width: 7px;
            }
          }
        `}</style>
      </main>
    );
  }
  return (
    <main className="myrecipebook-page myrecipebook-page--revealed">
      <section className="myrecipebook-hero myrecipebook-hero-upgrade">
        <div className="recipe-hero-panel">
          <p className="recipe-eyebrow">
            {isStaffRecipeViewer
              ? 'Staff Recipe Viewer'
              : 'Recipe System Dashboard'}
          </p>
          <h1 className="title">
            {isStaffRecipeViewer
              ? 'Read-Only Recipe Library'
              : 'My Recipe Book Dashboard'}
          </h1>
          <p className="subtitle">
            {isStaffRecipeViewer
              ? 'View approved recipe cards in read-only staff mode.'
              : 'Manage raw materials, build recipe cards, and finalize recipe costing from one dashboard.'}
          </p>

        </div>
      </section>

      <section className="recipe-dashboard-shell" aria-label="My Recipe Book dashboard">
        <div className="recipe-kpi-grid">
          <article className="recipe-kpi-card">
            <span>
              {isStaffRecipeViewer
                ? 'Access Level'
                : 'Created By'}
            </span>
            <strong>
              {isStaffRecipeViewer
                ? 'Staff'
                : 'Chef Alex'}
            </strong>
            <p>
              {isStaffRecipeViewer
                ? 'Recipe viewing only'
                : 'System owner'}
            </p>
          </article>
        </div>

        <section className="recipe-modules-panel" aria-label="Recipe system modules">
          <div className="recipe-panel-head">
            <div>
              <p className="recipe-eyebrow">
                {isStaffRecipeViewer
                  ? 'Staff Access'
                  : 'Control Center'}
              </p>
              <h2>
                {isStaffRecipeViewer
                  ? 'Available Module'
                  : 'Management Panels'}
              </h2>
              <p>
                {isStaffRecipeViewer
                  ? 'Open the read-only Recipe Cards library.'
                  : 'Choose one panel to manage the complete flow from masterlist to recipe card to recipe costing.'}
              </p>
            </div>
          </div>

          <div className="recipe-module-grid">
            {visibleRecipeSystemModules.map((module) => (
              <Link
                key={module.id}
                href={module.href}
                onClick={(event) => openAnimatedLink(event, module.href, module.label)}
                className={`recipe-module-card recipe-module-card--${module.id} recipe-module-card--motion-${module.motion}`}
              >
                <div className={`recipe-module-icon recipe-module-icon--${module.motion}`} aria-hidden="true">
                  {module.icon}
                </div>
                <span>{module.meta}</span>
                <h3>{module.label}</h3>
                <p>{module.desc}</p>
                <div className="recipe-module-action">
                  <strong>Open Module</strong>
                  <b>→</b>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </section>

      {renderActionFeedback()}
      <style jsx global>{`
        .myrecipebook-page--revealed {
          animation: recipeDashboardReveal 520ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .myrecipebook-hero-upgrade {
          margin-bottom: 18px;
        }

        .recipe-hero-panel {
          max-width: 980px;
          margin: 0 auto;
          padding: clamp(28px, 5vw, 56px);
          border-radius: 34px;
          border: 1px solid rgba(214, 161, 58, 0.22);
          background:
            radial-gradient(circle at 14% 12%, rgba(240, 185, 74, 0.18), transparent 34%),
            radial-gradient(circle at 84% 24%, rgba(255, 200, 90, 0.14), transparent 30%),
            rgba(255, 255, 255, 0.78);
          box-shadow: 0 28px 86px rgba(11, 15, 16, 0.12);
          backdrop-filter: blur(16px);
        }

        .recipe-eyebrow {
          margin: 0 0 12px;
          color: #9b6a20;
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.18em;
          text-transform: uppercase;
        }

        .recipe-hero-actions {
          display: flex;
          justify-content: center;
          gap: 10px;
          flex-wrap: wrap;
          margin-top: 18px;
        }

        .premium-action-control,
        .premium-mini-control,
        .recipe-card-open-button,
        .recipe-module-card {
          position: relative !important;
          isolation: isolate !important;
          overflow: hidden !important;
          transform: translate3d(0, 0, 0);
          transform-origin: center !important;
          transition:
            transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 220ms cubic-bezier(0.22, 1, 0.36, 1),
            border-color 220ms ease,
            filter 220ms ease;
        }

        .premium-action-control {
          min-height: 52px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding-inline: 20px;
        }

        .premium-action-control::before,
        .premium-mini-control::before,
        .recipe-card-open-button::before,
        .recipe-module-card::before,
        .myrecipebook-auth__btn::before {
          content: '';
          position: absolute;
          inset: -70% auto -70% -85%;
          z-index: 1;
          width: 65%;
          background: linear-gradient(
            115deg,
            transparent,
            rgba(255, 255, 255, 0.58),
            transparent
          );
          transform: translateX(0) rotate(12deg);
          opacity: 0;
          pointer-events: none;
        }

        .premium-action-control:hover,
        .premium-mini-control:hover,
        .recipe-card-open-button:hover,
        .recipe-module-card:hover {
          transform: translateY(-8px) scale(1.025);
          border-color: rgba(214, 161, 58, 0.46);
          filter: saturate(1.08);
          box-shadow:
            0 34px 90px rgba(11, 15, 16, 0.16),
            0 12px 34px rgba(214, 161, 58, 0.22);
        }

        .premium-action-control:hover::before,
        .premium-mini-control:hover::before,
        .recipe-card-open-button:hover::before,
        .recipe-module-card:hover::before {
          opacity: 1;
          animation: premiumSweep 760ms ease forwards;
        }

        .premium-action-control:active,
        .premium-mini-control:active,
        .recipe-card-open-button:active,
        .recipe-module-card:active {
          transform: scale(0.96);
        }

        .premium-mini-control {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .premium-mini-control--danger:hover {
          border-color: rgba(180, 35, 24, 0.28);
          box-shadow:
            0 24px 62px rgba(11, 15, 16, 0.12),
            0 10px 26px rgba(180, 35, 24, 0.12);
        }

        .recipe-dashboard-shell {
          display: grid;
          gap: 18px;
          margin: 0 auto 24px;
        }

        .recipe-kpi-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .recipe-kpi-card,
        .recipe-modules-panel {
          border: 1px solid rgba(214, 161, 58, 0.18);
          background:
            radial-gradient(circle at 12% 0%, rgba(240, 185, 74, 0.13), transparent 34%),
            rgba(255, 255, 255, 0.82);
          box-shadow: 0 22px 70px rgba(11, 15, 16, 0.1);
          backdrop-filter: blur(16px);
        }

        .recipe-kpi-card {
          min-height: 126px;
          padding: 20px;
          border-radius: 24px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .recipe-kpi-card span {
          color: rgba(23, 29, 31, 0.58);
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }

        .recipe-kpi-card strong {
          display: block;
          color: #171d1f;
          font-size: clamp(28px, 3vw, 42px);
          line-height: 0.9;
          font-weight: 950;
          letter-spacing: -0.06em;
        }

        .recipe-kpi-card p {
          margin: 0;
          color: rgba(23, 29, 31, 0.58);
          font-size: 13px;
          font-weight: 650;
        }

        .recipe-modules-panel {
          padding: clamp(18px, 3vw, 30px);
          border-radius: 34px;
        }

        .recipe-panel-head {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 18px;
          margin-bottom: 20px;
          padding-bottom: 18px;
          border-bottom: 1px solid rgba(214, 161, 58, 0.16);
        }

        .recipe-panel-head--compact {
          margin-bottom: 18px;
        }

        .recipe-panel-head h2 {
          margin: 0;
          color: #171d1f;
          font-size: clamp(32px, 4vw, 62px);
          line-height: 0.94;
          letter-spacing: -0.075em;
        }

        .recipe-panel-head p:not(.recipe-eyebrow) {
          max-width: 760px;
          margin: 10px 0 0;
          color: rgba(23, 29, 31, 0.68);
          font-size: 14px;
          line-height: 1.65;
          font-weight: 650;
        }

        .recipe-module-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }

        .recipe-module-card {
          min-height: 250px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 14px;
          padding: 22px;
          border-radius: 28px;
          border: 1px solid rgba(214, 161, 58, 0.18);
          background:
            linear-gradient(135deg, rgba(255, 255, 255, 0.9), rgba(247, 242, 232, 0.72)),
            radial-gradient(circle at top right, rgba(240, 185, 74, 0.16), transparent 34%);
          box-shadow: 0 18px 54px rgba(11, 15, 16, 0.08);
          color: inherit;
          text-decoration: none;
        }

        .recipe-module-card::after {
          content: '';
          position: absolute;
          inset: 0;
          z-index: 0;
          opacity: 0;
          background:
            radial-gradient(circle at 18% 10%, rgba(240, 185, 74, 0.18), transparent 28%),
            radial-gradient(circle at 85% 18%, rgba(255, 255, 255, 0.42), transparent 30%);
          transition: opacity 220ms ease;
          pointer-events: none;
        }

        .recipe-module-card:hover::after {
          opacity: 1;
        }

        .recipe-module-icon {
          width: 64px;
          height: 64px;
          position: relative;
          z-index: 2;
          display: grid;
          place-items: center;
          border-radius: 22px;
          border: 1px solid rgba(214, 161, 58, 0.28);
          background:
            radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.74), transparent 42%),
            linear-gradient(135deg, rgba(240, 185, 74, 0.3), rgba(214, 161, 58, 0.14));
          color: #9b6a20;
          font-size: 32px;
          font-weight: 950;
          box-shadow: 0 16px 34px rgba(214, 161, 58, 0.16);
          transition:
            transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 260ms ease,
            background 260ms ease;
        }

        .recipe-module-card:hover .recipe-module-icon {
          transform: translateY(-8px) rotate(-6deg) scale(1.12);
          background:
            radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.88), transparent 42%),
            linear-gradient(135deg, rgba(240, 185, 74, 0.56), rgba(214, 161, 58, 0.25));
          box-shadow:
            0 20px 46px rgba(214, 161, 58, 0.28),
            inset 0 1px 0 rgba(255, 255, 255, 0.85);
        }

        .recipe-module-card--motion-gear:hover .recipe-module-icon {
          animation: professionalGearSpin 820ms linear infinite;
        }

        .recipe-module-card--motion-chef:hover .recipe-module-icon {
          animation: professionalChefLift 860ms ease-in-out infinite;
        }

        .recipe-module-card--motion-money:hover .recipe-module-icon {
          animation: professionalCostPulse 760ms ease-in-out infinite;
        }

        .recipe-module-card span {
          position: relative;
          z-index: 2;
          color: #9b6a20;
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.14em;
          text-transform: uppercase;
        }

        .recipe-module-card h3 {
          position: relative;
          z-index: 2;
          margin: 0;
          color: #171d1f;
          font-size: clamp(24px, 2.5vw, 36px);
          line-height: 0.98;
          letter-spacing: -0.06em;
        }

        .recipe-module-card p {
          position: relative;
          z-index: 2;
          margin: 0;
          color: rgba(23, 29, 31, 0.68);
          font-size: 13.5px;
          line-height: 1.65;
          font-weight: 650;
        }

        .recipe-module-action {
          min-height: 46px;
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 0 14px;
          border-radius: 16px;
          border: 1px solid rgba(214, 161, 58, 0.24);
          background: rgba(255, 255, 255, 0.76);
          transition:
            transform 220ms ease,
            background 220ms ease,
            box-shadow 220ms ease;
        }

        .recipe-module-card:hover .recipe-module-action {
          transform: translateX(6px);
          background: rgba(255, 255, 255, 0.92);
          box-shadow: 0 12px 28px rgba(214, 161, 58, 0.18);
        }

        .recipe-module-action strong,
        .recipe-module-action b {
          color: #9b6a20;
          font-size: 13px;
          font-weight: 950;
        }

        .recipe-module-action b {
          font-size: 22px;
          transition: transform 220ms ease;
        }

        .recipe-module-card:hover .recipe-module-action b {
          transform: translateX(8px);
        }

        .recipe-collection-card {
          position: relative;
          overflow: hidden;
          isolation: isolate;
        }

        .recipe-card-open-button {
          display: block;
          min-height: 100%;
          border-radius: inherit;
        }

        .recipe-card-open-button::after {
          content: 'Open';
          position: absolute;
          right: 16px;
          bottom: 16px;
          z-index: 4;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 38px;
          padding: 0 14px;
          border-radius: 999px;
          color: #171d1f;
          background: rgba(255, 255, 255, 0.82);
          border: 1px solid rgba(214, 161, 58, 0.22);
          box-shadow: 0 12px 28px rgba(214, 161, 58, 0.18);
          font-size: 12px;
          font-weight: 950;
          opacity: 0;
          transform: translateY(10px);
          transition:
            opacity 220ms ease,
            transform 220ms ease;
        }

        .recipe-card-open-button:hover::after {
          opacity: 1;
          transform: translateY(0);
        }

        .myrecipebook-card__image {
          transition:
            transform 320ms cubic-bezier(0.22, 1, 0.36, 1),
            filter 320ms ease;
        }

        .recipe-card-open-button:hover .myrecipebook-card__image {
          transform: scale(1.045);
          filter: saturate(1.08) contrast(1.02);
        }

        .myrecipebook-card__body {
          position: relative;
          z-index: 2;
        }

        .recipe-card-actions {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          padding: 0 16px 16px;
        }

        .recipe-action-toast {
          position: fixed;
          right: 24px;
          bottom: 24px;
          z-index: 2147483647;
          min-width: min(360px, calc(100vw - 48px));
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 16px 18px;
          border-radius: 22px;
          border: 1px solid rgba(214, 161, 58, 0.32);
          color: #171d1f;
          background:
            radial-gradient(circle at 16% 0%, rgba(240, 185, 74, 0.26), transparent 42%),
            rgba(255, 255, 255, 0.94);
          box-shadow:
            0 28px 90px rgba(11, 15, 16, 0.22),
            0 0 0 8px rgba(214, 161, 58, 0.08);
          backdrop-filter: blur(18px);
          animation: toastGrandEntrance 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .recipe-action-toast__icon {
          width: 48px;
          height: 48px;
          display: grid;
          place-items: center;
          flex: 0 0 48px;
          border-radius: 18px;
          color: #171d1f;
          background: linear-gradient(135deg, #f0b94a, #d6a13a);
          box-shadow:
            0 14px 30px rgba(214, 161, 58, 0.34),
            inset 0 1px 0 rgba(255, 255, 255, 0.62);
          font-size: 22px;
          font-weight: 950;
          animation: toastIconPop 780ms ease both;
        }

        .recipe-action-toast strong {
          display: block;
          color: #171d1f;
          font-size: 14px;
          font-weight: 950;
        }

        .recipe-action-toast p {
          margin: 4px 0 0;
          color: rgba(23, 29, 31, 0.62);
          font-size: 12px;
          font-weight: 750;
        }

        .recipe-action-toast__fireworks {
          position: absolute;
          inset: 50% auto auto 50%;
          pointer-events: none;
        }

        .recipe-action-toast__fireworks span {
          --angle: calc(var(--i) * 20deg);
          position: absolute;
          left: 0;
          top: 0;
          width: 7px;
          height: 7px;
          border-radius: 999px;
          background: linear-gradient(135deg, #f0b94a, #fff4c2);
          box-shadow: 0 0 18px rgba(255, 200, 90, 0.9);
          transform: rotate(var(--angle)) translateX(0);
          animation: toastFirework 900ms ease-out both;
        }

        .recipe-click-fireworks {
          position: fixed;
          left: var(--burst-x);
          top: var(--burst-y);
          z-index: 2147483646;
          width: 1px;
          height: 1px;
          pointer-events: none;
        }

        .recipe-click-fireworks span {
          --angle: calc(var(--i) * 20deg);
          position: absolute;
          left: 0;
          top: 0;
          width: 8px;
          height: 8px;
          border-radius: 999px;
          background: linear-gradient(135deg, #f0b94a, #fff4c2);
          box-shadow:
            0 0 18px rgba(255, 200, 90, 0.95),
            0 0 34px rgba(214, 161, 58, 0.5);
          transform: rotate(var(--angle)) translateX(0);
          animation: clickFirework 880ms ease-out both;
        }

        @keyframes recipeDashboardReveal {
          from {
            opacity: 0;
            transform: translateY(14px) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes premiumSweep {
          from {
            transform: translateX(0) rotate(12deg);
          }
          to {
            transform: translateX(440%) rotate(12deg);
          }
        }

        @keyframes professionalGearSpin {
          to {
            transform: translateY(-8px) rotate(354deg) scale(1.12);
          }
        }

        @keyframes professionalChefLift {
          0%,
          100% {
            transform: translateY(-8px) rotate(-6deg) scale(1.12);
          }
          50% {
            transform: translateY(-12px) rotate(4deg) scale(1.16);
          }
        }

        @keyframes professionalCostPulse {
          0%,
          100% {
            transform: translateY(-8px) scale(1.12);
          }
          50% {
            transform: translateY(-12px) scale(1.2);
            box-shadow:
              0 0 0 8px rgba(214, 161, 58, 0.1),
              0 20px 46px rgba(214, 161, 58, 0.32);
          }
        }

        @keyframes toastGrandEntrance {
          from {
            opacity: 0;
            transform: translateY(24px) scale(0.92);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes toastIconPop {
          0% {
            transform: scale(0.72) rotate(-12deg);
          }
          55% {
            transform: scale(1.18) rotate(8deg);
          }
          100% {
            transform: scale(1) rotate(0deg);
          }
        }

        @keyframes toastFirework {
          0% {
            opacity: 1;
            transform: rotate(var(--angle)) translateX(0) scale(1);
          }
          100% {
            opacity: 0;
            transform: rotate(var(--angle)) translateX(118px) scale(0.15);
          }
        }

        @keyframes clickFirework {
          0% {
            opacity: 1;
            transform: rotate(var(--angle)) translateX(0) scale(1);
          }
          62% {
            opacity: 1;
          }
          100% {
            opacity: 0;
            transform: rotate(var(--angle)) translateX(96px) scale(0.12);
          }
        }

        @media (max-width: 1180px) {
          .recipe-module-grid,
          .recipe-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 980px) {
          .recipe-command-grid,
          .recipe-command-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 620px) {
          .recipe-command-grid,
          .recipe-command-stats {
            grid-template-columns: 1fr;
          }

          .recipe-hero-panel {
            border-radius: 26px;
          }

          .recipe-command-card {
            min-height: auto;
          }

          .recipe-module-grid,
          .recipe-kpi-grid {
            grid-template-columns: 1fr;
          }

          .recipe-action-toast {
            right: 14px;
            bottom: 14px;
            min-width: calc(100vw - 28px);
          }
        }
      `}</style>
    </main>
  );
}