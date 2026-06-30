// app/myrecipebook/page.tsx
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

type Group = {
  id: string;
  title: string;
  image: string;
  link: string;
  desc: string;
};

type Category = {
  id: string;
  title: string;
  image: string;
  desc: string;
  groups: Group[];
  password?: string;
};

const STORAGE_KEY = 'myrecipebook:categories:v1';

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function cleanPassword(value?: string) {
  return (value ?? '').trim();
}

const RECIPE_SYSTEM_CATEGORY: Category = {
  id: 'recipe-management-system',
  title: 'Recipe Management System',
  image: '/allabout.png',
  desc: 'Masterlist, recipe cards, recipe costing, dashboard, and PDF export tools.',
  groups: [
    {
      id: 'recipe-dashboard',
      title: 'Dashboard',
      image: '/allabout.png',
      link: '/myrecipebook/dashboard',
      desc: 'Recipe system overview, controls, quick actions, and connected module access.',
    },
    {
      id: 'raw-materials-masterlist',
      title: 'Raw Materials Masterlist',
      image: '/allabout.png',
      link: '/myrecipebook/raw-materials',
      desc: 'Product masterlist, supplier details, unit prices, and UOM control.',
    },
    {
      id: 'recipe-cards',
      title: 'Recipe Cards',
      image: '/allabout.png',
      link: '/myrecipebook/recipes',
      desc: 'Recipe information, linked ingredients, methods, and automatic ingredient costing.',
    },
    {
      id: 'recipe-costing',
      title: 'Recipe Costing',
      image: '/allabout.png',
      link: '/myrecipebook/recipe-costing',
      desc: 'Recipe cost, portion cost, markup, selling price, cost percentage, and PDF export.',
    },
  ],
  password: '',
};

function mergeRequiredCategories(savedCategories: Category[]) {
  const existingSystem = savedCategories.find((category) => category.id === RECIPE_SYSTEM_CATEGORY.id);
  const otherCategories = savedCategories.filter((category) => category.id !== RECIPE_SYSTEM_CATEGORY.id);

  const systemCategory: Category = existingSystem
    ? {
        ...existingSystem,
        title: RECIPE_SYSTEM_CATEGORY.title,
        image: RECIPE_SYSTEM_CATEGORY.image,
        desc: RECIPE_SYSTEM_CATEGORY.desc,
        groups: RECIPE_SYSTEM_CATEGORY.groups,
      }
    : RECIPE_SYSTEM_CATEGORY;

  return [systemCategory, ...otherCategories];
}

const DEFAULT_CATEGORIES: Category[] = [
  RECIPE_SYSTEM_CATEGORY,
  {
    id: 'the-globe',
    title: 'The Globe',
    image: '/allabout.png',
    desc: 'A complete recipe collection for The Globe — organized by pastry, sauces, gastronomy, and chef knowledge.',
    groups: [
      {
        id: 'pastry',
        title: 'Pastry & Bakery',
        image: '/pastry.png',
        link: '/myrecipebook/pastry',
        desc: 'Where artistry meets precision — signature desserts and pastry innovations.',
      },
      {
        id: 'sauces',
        title: 'Sauces',
        image: '/sauces.png',
        link: '/myrecipebook/sauces',
        desc: 'Emulsions, reductions, and pure culinary craft.',
      },
      {
        id: 'molecular',
        title: 'Gastronomy & Molecular',
        image: '/molecular.png',
        link: '/myrecipebook/molecular',
        desc: 'Science meets art — modernist techniques, textures, and transformation.',
      },
      {
        id: 'allabout',
        title: 'All About',
        image: '/allabout.png',
        link: '/myrecipebook/allabout',
        desc: 'Notes, foundations, preparations, and chef utilities.',
      },
    ],
    password: '',
  },
];

export default function MyRecipeBook() {
  const [password, setPassword] = useState('');
  const [accessGranted, setAccessGranted] = useState(false);
  const [gateStatus, setGateStatus] = useState<'idle' | 'error' | 'unlocking'>('idle');
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [unlockedCategoryIds, setUnlockedCategoryIds] = useState<string[]>([]);
  const [unlockCategoryId, setUnlockCategoryId] = useState<string | null>(null);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [showUnlockPassword, setShowUnlockPassword] = useState(false);
  const [passwordCategoryId, setPasswordCategoryId] = useState<string | null>(null);
  const [oldCategoryPassword, setOldCategoryPassword] = useState('');
  const [newCategoryPassword, setNewCategoryPassword] = useState('');
  const [showOldCategoryPassword, setShowOldCategoryPassword] = useState(false);
  const [showNewCategoryPassword, setShowNewCategoryPassword] = useState(false);
  const gateTimerRef = useRef<ReturnType<typeof window.setTimeout> | null>(null);
  const router = useRouter();

  const correctPassword = 'TH9999';

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    try {
      const parsed: Category[] = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        setCategories(mergeRequiredCategories(parsed));
      }
    } catch {
      setCategories(DEFAULT_CATEGORIES);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    return () => {
      if (gateTimerRef.current) {
        window.clearTimeout(gateTimerRef.current);
      }
    };
  }, []);

  const activeCategory = useMemo(
    () => categories.find((category) => category.id === activeCategoryId) || null,
    [categories, activeCategoryId],
  );

  const unlockCategory = useMemo(
    () => categories.find((category) => category.id === unlockCategoryId) || null,
    [categories, unlockCategoryId],
  );

  const passwordCategory = useMemo(
    () => categories.find((category) => category.id === passwordCategoryId) || null,
    [categories, passwordCategoryId],
  );

  const totalGroups = useMemo(
    () => categories.reduce((total, category) => total + category.groups.length, 0),
    [categories],
  );

  const visibleCategories = useMemo(
    () => categories.filter((category) => category.id !== RECIPE_SYSTEM_CATEGORY.id),
    [categories],
  );

  const visibleTotalGroups = useMemo(
    () => visibleCategories.reduce((total, category) => total + category.groups.length, 0),
    [visibleCategories],
  );

  const visibleProtectedCategories = useMemo(
    () => visibleCategories.filter((category) => cleanPassword(category.password)).length,
    [visibleCategories],
  );

  const recipeSystemModules = [
    {
      id: 'raw-materials',
      href: '/myrecipebook/raw-materials',
      label: 'Raw Materials',
      desc: 'Masterlist for products, supplier details, UOM, and unit pricing.',
      meta: 'Masterlist',
    },
    {
      id: 'recipe-cards',
      href: '/myrecipebook/recipes',
      label: 'Recipe Cards',
      desc: 'Recipe documentation, ingredients, image, waste %, and methods.',
      meta: 'Recipe Only',
    },
    {
      id: 'recipe-costing',
      href: '/myrecipebook/recipe-costing',
      label: 'Recipe Costing',
      desc: 'Cost calculation, target cost %, selling price, margin, and PDF export.',
      meta: 'Costing',
    },
  ];

  function handleAccess() {
    if (gateTimerRef.current) {
      window.clearTimeout(gateTimerRef.current);
    }

    if (password.trim() === correctPassword) {
      setGateStatus('unlocking');

      gateTimerRef.current = window.setTimeout(() => {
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

  function openCategory(category: Category) {
    if (!cleanPassword(category.password) || unlockedCategoryIds.includes(category.id)) {
      setActiveCategoryId(category.id);
      return;
    }

    setUnlockCategoryId(category.id);
    setUnlockPassword('');
    setShowUnlockPassword(false);
  }

  function submitUnlockCategory() {
    if (!unlockCategory) return;

    if (cleanPassword(unlockPassword) === cleanPassword(unlockCategory.password)) {
      setUnlockedCategoryIds((prev) =>
        prev.includes(unlockCategory.id) ? prev : [...prev, unlockCategory.id],
      );
      setActiveCategoryId(unlockCategory.id);
      setUnlockCategoryId(null);
      setUnlockPassword('');
      setShowUnlockPassword(false);
    } else {
      alert('Incorrect category password.');
      setUnlockPassword('');
    }
  }

  function closeUnlockModal() {
    setUnlockCategoryId(null);
    setUnlockPassword('');
    setShowUnlockPassword(false);
  }

  function openPasswordModal(categoryId: string) {
    setPasswordCategoryId(categoryId);
    setOldCategoryPassword('');
    setNewCategoryPassword('');
    setShowOldCategoryPassword(false);
    setShowNewCategoryPassword(false);
  }

  function closePasswordModal() {
    setPasswordCategoryId(null);
    setOldCategoryPassword('');
    setNewCategoryPassword('');
    setShowOldCategoryPassword(false);
    setShowNewCategoryPassword(false);
  }

  function saveCategoryPassword() {
    if (!passwordCategory) return;

    if (
      cleanPassword(passwordCategory.password) &&
      cleanPassword(oldCategoryPassword) !== cleanPassword(passwordCategory.password)
    ) {
      alert('Old password is incorrect.');
      setOldCategoryPassword('');
      return;
    }

    if (!cleanPassword(newCategoryPassword)) {
      alert('Please enter a new password.');
      return;
    }

    setCategories((prev) =>
      prev.map((category) =>
        category.id === passwordCategory.id
          ? { ...category, password: cleanPassword(newCategoryPassword) }
          : category,
      ),
    );

    setUnlockedCategoryIds((prev) =>
      prev.filter((categoryId) => categoryId !== passwordCategory.id),
    );

    closePasswordModal();
  }

  function removeCategoryPassword() {
    if (!passwordCategory || !cleanPassword(passwordCategory.password)) return;

    if (cleanPassword(oldCategoryPassword) !== cleanPassword(passwordCategory.password)) {
      alert('Old password is incorrect.');
      setOldCategoryPassword('');
      return;
    }

    if (!confirm(`Remove password from "${passwordCategory.title}"?`)) return;

    setCategories((prev) =>
      prev.map((category) =>
        category.id === passwordCategory.id ? { ...category, password: '' } : category,
      ),
    );

    setUnlockedCategoryIds((prev) =>
      prev.filter((categoryId) => categoryId !== passwordCategory.id),
    );

    closePasswordModal();
  }

  function addCategory() {
    const title = prompt('Category name');
    if (!title?.trim()) return;

    const desc = prompt('Category description') || 'Recipe category.';
    const image = prompt('PNG icon path', '/allabout.png') || '/allabout.png';

    const category: Category = {
      id: uid(),
      title: title.trim(),
      image: image.trim(),
      desc: desc.trim(),
      groups: [],
      password: '',
    };

    setCategories((prev) => [category, ...prev]);
  }

  function renameCategory(categoryId: string) {
    const category = categories.find((item) => item.id === categoryId);
    if (!category) return;

    const title = prompt('Rename category', category.title);
    if (!title?.trim()) return;

    setCategories((prev) =>
      prev.map((item) =>
        item.id === categoryId ? { ...item, title: title.trim() } : item,
      ),
    );
  }

  function deleteCategory(categoryId: string) {
    const category = categories.find((item) => item.id === categoryId);
    if (!category) return;

    if (!confirm(`Delete category "${category.title}"?`)) return;

    setCategories((prev) => prev.filter((item) => item.id !== categoryId));
    setUnlockedCategoryIds((prev) => prev.filter((item) => item !== categoryId));

    if (activeCategoryId === categoryId) {
      setActiveCategoryId(null);
    }
  }

  function editCategoryIcon(categoryId: string) {
    const category = categories.find((item) => item.id === categoryId);
    if (!category) return;

    const image = prompt('PNG icon path', category.image);
    if (!image?.trim()) return;

    setCategories((prev) =>
      prev.map((item) =>
        item.id === categoryId ? { ...item, image: image.trim() } : item,
      ),
    );
  }

  function addGroup(categoryId: string) {
    const title = prompt('Group name');
    if (!title?.trim()) return;

    const desc = prompt('Group description') || 'Recipe group.';
    const image = prompt('PNG icon path', '/allabout.png') || '/allabout.png';
    const link =
      prompt('Group page link', `/myrecipebook/${title.toLowerCase().replaceAll(' ', '-')}`) ||
      `/myrecipebook/${title.toLowerCase().replaceAll(' ', '-')}`;

    const group: Group = {
      id: uid(),
      title: title.trim(),
      image: image.trim(),
      link: link.trim(),
      desc: desc.trim(),
    };

    setCategories((prev) =>
      prev.map((category) =>
        category.id === categoryId
          ? { ...category, groups: [group, ...category.groups] }
          : category,
      ),
    );
  }

  function renameGroup(categoryId: string, groupId: string) {
    const group = categories
      .find((category) => category.id === categoryId)
      ?.groups.find((item) => item.id === groupId);

    if (!group) return;

    const title = prompt('Rename group', group.title);
    if (!title?.trim()) return;

    setCategories((prev) =>
      prev.map((category) =>
        category.id === categoryId
          ? {
              ...category,
              groups: category.groups.map((item) =>
                item.id === groupId ? { ...item, title: title.trim() } : item,
              ),
            }
          : category,
      ),
    );
  }

  function deleteGroup(categoryId: string, groupId: string) {
    const group = categories
      .find((category) => category.id === categoryId)
      ?.groups.find((item) => item.id === groupId);

    if (!group) return;

    if (!confirm(`Delete group "${group.title}"?`)) return;

    setCategories((prev) =>
      prev.map((category) =>
        category.id === categoryId
          ? {
              ...category,
              groups: category.groups.filter((item) => item.id !== groupId),
            }
          : category,
      ),
    );
  }

  function editGroupIcon(categoryId: string, groupId: string) {
    const group = categories
      .find((category) => category.id === categoryId)
      ?.groups.find((item) => item.id === groupId);

    if (!group) return;

    const image = prompt('PNG icon path', group.image);
    if (!image?.trim()) return;

    setCategories((prev) =>
      prev.map((category) =>
        category.id === categoryId
          ? {
              ...category,
              groups: category.groups.map((item) =>
                item.id === groupId ? { ...item, image: image.trim() } : item,
              ),
            }
          : category,
      ),
    );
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
            Protected culinary system. Enter your access password to open the dashboard.
          </p>

          <input
            type="password"
            placeholder="Enter Password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (gateStatus === 'error') setGateStatus('idle');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && gateStatus !== 'unlocking') {
                handleAccess();
              }
            }}
            className="myrecipebook-auth__input"
            disabled={gateStatus === 'unlocking'}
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
            className="btn myrecipebook-auth__btn"
            disabled={gateStatus === 'unlocking'}
          >
            <span>{gateStatus === 'unlocking' ? 'Unlocking...' : 'Unlock My Recipe Book'}</span>
          </button>
        </div>

        <style jsx>{`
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
            min-height: 48px;
            min-width: 210px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            transition:
              transform 180ms ease,
              box-shadow 180ms ease,
              filter 180ms ease;
          }

          .myrecipebook-auth__btn::before {
            content: '';
            position: absolute;
            inset: -60% auto -60% -80%;
            width: 54%;
            background: linear-gradient(
              115deg,
              transparent,
              rgba(255, 255, 255, 0.5),
              transparent
            );
            transform: rotate(12deg);
            opacity: 0;
            pointer-events: none;
          }

          .myrecipebook-auth__btn:hover:not(:disabled) {
            transform: translateY(-2px);
            filter: saturate(1.08);
            box-shadow: 0 16px 34px rgba(214, 161, 58, 0.28);
          }

          .myrecipebook-auth__btn:hover:not(:disabled)::before {
            opacity: 1;
            animation: vaultButtonSweep 760ms ease forwards;
          }

          .myrecipebook-auth__btn:active:not(:disabled) {
            transform: scale(0.965);
          }

          .myrecipebook-auth__btn:disabled {
            cursor: wait;
            opacity: 0.88;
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

          @keyframes vaultButtonSweep {
            from {
              transform: translateX(0) rotate(12deg);
            }
            to {
              transform: translateX(430%) rotate(12deg);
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

          @media (prefers-reduced-motion: reduce) {
            .myrecipebook-auth,
            .myrecipebook-auth::before,
            .recipe-vault-card,
            .recipe-vault-glow,
            .recipe-vault-lock,
            .recipe-vault-lock__shackle,
            .recipe-vault-lock__body,
            .myrecipebook-auth__input,
            .myrecipebook-auth__btn,
            .myrecipebook-auth__btn::before {
              animation: none !important;
              transition: none !important;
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
          <p className="recipe-eyebrow">Recipe System Dashboard</p>
          <h1 className="title">{activeCategory ? activeCategory.title : 'My Recipe Book Dashboard'}</h1>
          <p className="subtitle">
            {activeCategory
              ? 'Select a recipe group under this category.'
              : 'Manage raw materials, build recipe cards, and finalize recipe costing from one dashboard.'}
          </p>

          <div className="recipe-hero-actions">
            {activeCategory ? (
              <>
                <button type="button" className="btn" onClick={() => setActiveCategoryId(null)}>
                  Dashboard
                </button>
                <button type="button" className="btn" onClick={() => addGroup(activeCategory.id)}>
                  Add Group
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn" onClick={addCategory}>
                  Add Category
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {!activeCategory && (
        <section className="recipe-dashboard-shell" aria-label="My Recipe Book dashboard">
          <div className="recipe-kpi-grid">
            <article className="recipe-kpi-card">
              <span>Total Categories</span>
              <strong>{visibleCategories.length}</strong>
              <p>Recipe groups and collections</p>
            </article>
            <article className="recipe-kpi-card">
              <span>Total Groups</span>
              <strong>{visibleTotalGroups}</strong>
              <p>Organized recipe sections</p>
            </article>
            <article className="recipe-kpi-card">
              <span>Protected</span>
              <strong>{visibleProtectedCategories}</strong>
              <p>Password controlled categories</p>
            </article>
            <article className="recipe-kpi-card">
              <span>Created By</span>
              <strong>Chef Alex</strong>
              <p>System owner</p>
            </article>
          </div>

          <section className="recipe-modules-panel" aria-label="Recipe system modules">
            <div className="recipe-panel-head">
              <div>
                <p className="recipe-eyebrow">Control Center</p>
                <h2>Management Panels</h2>
                <p>Choose one panel to manage the complete flow from masterlist to recipe card to recipe costing.</p>
              </div>
            </div>

            <div className="recipe-module-grid">
              {recipeSystemModules.map((module) => (
                <Link key={module.id} href={module.href} className={`recipe-module-card recipe-module-card--${module.id}`}>
                  <div className="recipe-module-icon" aria-hidden="true">
                    {module.id === 'raw-materials' && '□'}
                    {module.id === 'recipe-cards' && '▤'}
                    {module.id === 'recipe-costing' && '₱'}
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
      )}

      {!activeCategory ? (
        <section className="recipe-categories-panel" aria-label="Recipe categories">
          <div className="recipe-panel-head recipe-panel-head--compact">
            <div>
              <p className="recipe-eyebrow">Collections</p>
              <h2>Recent Categories</h2>
              <p>Your recipe groups and protected collections.</p>
            </div>
          </div>

          <div className="myrecipebook-grid">
          {visibleCategories.map((category) => (
            <div key={category.id} className="myrecipebook-card">
              <button
                type="button"
                onClick={() => openCategory(category)}
                aria-label={`Open ${category.title}`}
                style={{
                  border: 0,
                  background: 'transparent',
                  padding: 0,
                  width: '100%',
                  cursor: 'pointer',
                  textAlign: 'inherit',
                }}
              >
                <Image
                  src={category.image}
                  alt={category.title}
                  width={600}
                  height={400}
                  className="myrecipebook-card__image"
                />
                <div className="myrecipebook-card__body">
                  <h3 className="myrecipebook-card__title">
                    {cleanPassword(category.password) ? '🔒 ' : ''}
                    {category.title}
                  </h3>
                  <p className="myrecipebook-card__desc">{category.desc}</p>
                </div>
              </button>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '0 16px 16px' }}>
                <button type="button" className="btn-ghost" onClick={() => editCategoryIcon(category.id)}>
                  PNG Icon
                </button>
                <button type="button" className="btn-ghost" onClick={() => renameCategory(category.id)}>
                  Rename
                </button>
                <button type="button" className="btn-ghost" onClick={() => openPasswordModal(category.id)}>
                  {cleanPassword(category.password) ? 'Change Password' : 'Set Password'}
                </button>
                <button type="button" className="btn-ghost" onClick={() => deleteCategory(category.id)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
          </div>
        </section>
      ) : (
        <div className="myrecipebook-grid">
          {activeCategory.groups.map((group) => (
            <div key={group.id} className="myrecipebook-card">
              <button
                type="button"
                onClick={() => router.push(group.link)}
                aria-label={`Open ${group.title}`}
                style={{
                  border: 0,
                  background: 'transparent',
                  padding: 0,
                  width: '100%',
                  cursor: 'pointer',
                  textAlign: 'inherit',
                }}
              >
                <Image
                  src={group.image}
                  alt={group.title}
                  width={600}
                  height={400}
                  className="myrecipebook-card__image"
                />
                <div className="myrecipebook-card__body">
                  <h3 className="myrecipebook-card__title">{group.title}</h3>
                  <p className="myrecipebook-card__desc">{group.desc}</p>
                </div>
              </button>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '0 16px 16px' }}>
                <button type="button" className="btn-ghost" onClick={() => editGroupIcon(activeCategory.id, group.id)}>
                  PNG Icon
                </button>
                <button type="button" className="btn-ghost" onClick={() => renameGroup(activeCategory.id, group.id)}>
                  Rename
                </button>
                <button type="button" className="btn-ghost" onClick={() => deleteGroup(activeCategory.id, group.id)}>
                  Delete
                </button>
              </div>
            </div>
          ))}

          {activeCategory.groups.length === 0 && (
            <div className="myrecipebook-card">
              <div className="myrecipebook-card__body">
                <h3 className="myrecipebook-card__title">No groups yet</h3>
                <p className="myrecipebook-card__desc">Create your first group inside this category.</p>
              </div>
            </div>
          )}
        </div>
      )}

      {unlockCategory && (
        <div className="myrecipebook-modal" role="dialog" aria-modal="true" aria-label="Unlock category">
          <div className="myrecipebook-modal__card">
            <h2 className="myrecipebook-modal__title">Unlock {unlockCategory.title}</h2>
            <p className="myrecipebook-modal__desc">Enter this category password to access its groups.</p>

            <div className="myrecipebook-password-field">
              <input
                type={showUnlockPassword ? 'text' : 'password'}
                value={unlockPassword}
                onChange={(e) => setUnlockPassword(e.target.value)}
                placeholder="Category password"
                className="myrecipebook-password-field__input"
              />
              <button
                type="button"
                className="myrecipebook-password-field__toggle"
                onClick={() => setShowUnlockPassword((prev) => !prev)}
                aria-label={showUnlockPassword ? 'Hide password' : 'Show password'}
              >
                {showUnlockPassword ? '🙈' : '👁️'}
              </button>
            </div>

            <div className="myrecipebook-modal__actions">
              <button type="button" className="btn" onClick={submitUnlockCategory}>
                Unlock
              </button>
              <button type="button" className="btn-ghost" onClick={closeUnlockModal}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {passwordCategory && (
        <div className="myrecipebook-modal" role="dialog" aria-modal="true" aria-label="Set category password">
          <div className="myrecipebook-modal__card">
            <h2 className="myrecipebook-modal__title">
              {cleanPassword(passwordCategory.password) ? 'Change Password' : 'Set Password'}
            </h2>
            <p className="myrecipebook-modal__desc">
              {cleanPassword(passwordCategory.password)
                ? `Enter the old password first to change "${passwordCategory.title}".`
                : `Create a password for "${passwordCategory.title}".`}
            </p>

            {cleanPassword(passwordCategory.password) && (
              <div className="myrecipebook-password-field">
                <input
                  type={showOldCategoryPassword ? 'text' : 'password'}
                  value={oldCategoryPassword}
                  onChange={(e) => setOldCategoryPassword(e.target.value)}
                  placeholder="Old password"
                  className="myrecipebook-password-field__input"
                />
                <button
                  type="button"
                  className="myrecipebook-password-field__toggle"
                  onClick={() => setShowOldCategoryPassword((prev) => !prev)}
                  aria-label={showOldCategoryPassword ? 'Hide old password' : 'Show old password'}
                >
                  {showOldCategoryPassword ? '🙈' : '👁️'}
                </button>
              </div>
            )}

            <div className="myrecipebook-password-field">
              <input
                type={showNewCategoryPassword ? 'text' : 'password'}
                value={newCategoryPassword}
                onChange={(e) => setNewCategoryPassword(e.target.value)}
                placeholder="New password"
                className="myrecipebook-password-field__input"
              />
              <button
                type="button"
                className="myrecipebook-password-field__toggle"
                onClick={() => setShowNewCategoryPassword((prev) => !prev)}
                aria-label={showNewCategoryPassword ? 'Hide new password' : 'Show new password'}
              >
                {showNewCategoryPassword ? '🙈' : '👁️'}
              </button>
            </div>

            <div className="myrecipebook-modal__actions">
              <button type="button" className="btn" onClick={saveCategoryPassword}>
                Save Password
              </button>
              {cleanPassword(passwordCategory.password) && (
                <button type="button" className="btn-ghost" onClick={removeCategoryPassword}>
                  Remove Password
                </button>
              )}
              <button type="button" className="btn-ghost" onClick={closePasswordModal}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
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

        .recipe-command-center {
          margin: 0 auto 28px;
          padding: clamp(18px, 3vw, 32px);
          border-radius: 34px;
          border: 1px solid rgba(214, 161, 58, 0.2);
          background:
            radial-gradient(circle at 12% 0%, rgba(240, 185, 74, 0.16), transparent 34%),
            radial-gradient(circle at 88% 14%, rgba(255, 200, 90, 0.12), transparent 30%),
            rgba(255, 255, 255, 0.8);
          box-shadow: 0 24px 74px rgba(11, 15, 16, 0.1);
          backdrop-filter: blur(16px);
        }

        .recipe-command-head {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 18px;
          margin-bottom: 20px;
        }

        .recipe-command-head h2 {
          margin: 0;
          color: #171d1f;
          font-size: clamp(32px, 4vw, 62px);
          line-height: 0.94;
          letter-spacing: -0.075em;
        }

        .recipe-command-head p:not(.recipe-eyebrow) {
          max-width: 720px;
          margin: 12px 0 0;
          color: rgba(23, 29, 31, 0.68);
          font-size: 14px;
          line-height: 1.65;
          font-weight: 650;
        }

        .recipe-command-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }

        .recipe-command-card {
          min-height: 190px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 20px;
          padding: 20px;
          border-radius: 26px;
          border: 1px solid rgba(214, 161, 58, 0.16);
          background:
            radial-gradient(circle at top right, rgba(240, 185, 74, 0.13), transparent 34%),
            rgba(255, 255, 255, 0.82);
          box-shadow: 0 18px 54px rgba(11, 15, 16, 0.08);
          color: inherit;
          text-decoration: none;
          transition:
            transform 220ms ease,
            box-shadow 220ms ease,
            border-color 220ms ease;
        }

        .recipe-command-card:hover {
          transform: translateY(-5px);
          border-color: rgba(214, 161, 58, 0.36);
          box-shadow: 0 34px 90px rgba(11, 15, 16, 0.15);
        }

        .recipe-command-card span {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: fit-content;
          min-height: 28px;
          padding: 0 12px;
          border-radius: 999px;
          color: #171d1f;
          background: linear-gradient(135deg, #f0b94a, #d6a13a);
          box-shadow: 0 10px 24px rgba(214, 161, 58, 0.24);
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .recipe-command-card h3 {
          margin: auto 0 10px;
          color: #171d1f;
          font-size: clamp(23px, 2.5vw, 34px);
          line-height: 0.98;
          letter-spacing: -0.06em;
        }

        .recipe-command-card p {
          margin: 0;
          color: rgba(23, 29, 31, 0.68);
          font-size: 13.5px;
          line-height: 1.6;
          font-weight: 650;
        }

        .recipe-command-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-top: 14px;
        }

        .recipe-command-stats article {
          padding: 16px;
          border-radius: 20px;
          border: 1px solid rgba(214, 161, 58, 0.14);
          background: rgba(255, 255, 255, 0.72);
        }

        .recipe-command-stats span {
          display: block;
          margin-bottom: 8px;
          color: rgba(23, 29, 31, 0.58);
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .recipe-command-stats strong {
          display: block;
          color: #171d1f;
          font-size: clamp(22px, 2.5vw, 34px);
          line-height: 1;
          font-weight: 950;
          letter-spacing: -0.05em;
        }

        .myrecipebook-modal {
          position: fixed;
          inset: 0;
          z-index: 999999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 18px;
          background: rgba(0, 0, 0, 0.58);
          backdrop-filter: blur(10px);
        }

        .myrecipebook-modal__card {
          width: min(440px, 100%);
          border-radius: 22px;
          padding: 22px;
          background: rgba(255, 255, 255, 0.96);
          border: 1px solid rgba(0, 0, 0, 0.08);
          box-shadow: 0 30px 80px rgba(0, 0, 0, 0.28);
        }

        .myrecipebook-modal__title {
          margin: 0;
          font-size: 22px;
          font-weight: 900;
        }

        .myrecipebook-modal__desc {
          margin: 8px 0 16px;
          font-size: 14px;
          line-height: 1.5;
          opacity: 0.72;
        }

        .myrecipebook-password-field {
          position: relative;
          margin-top: 10px;
        }

        .myrecipebook-password-field__input {
          width: 100%;
          padding: 12px 48px 12px 12px;
          border-radius: 12px;
          border: 1px solid rgba(0, 0, 0, 0.15);
          font-size: 14px;
        }

        .myrecipebook-password-field__toggle {
          position: absolute;
          top: 50%;
          right: 8px;
          transform: translateY(-50%);
          height: 34px;
          width: 34px;
          border-radius: 10px;
          border: 1px solid rgba(0, 0, 0, 0.12);
          background: rgba(255, 255, 255, 0.9);
          cursor: pointer;
        }

        .myrecipebook-modal__actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 16px;
        }

        .recipe-dashboard-shell {
          display: grid;
          gap: 18px;
          margin: 0 auto 24px;
        }

        .recipe-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }

        .recipe-kpi-card,
        .recipe-modules-panel,
        .recipe-categories-panel {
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

        .recipe-modules-panel,
        .recipe-categories-panel {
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
          position: relative;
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
          overflow: hidden;
          transition:
            transform 220ms ease,
            box-shadow 220ms ease,
            border-color 220ms ease;
        }

        .recipe-module-card::after {
          content: '';
          position: absolute;
          inset: auto 16px 16px 16px;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(214, 161, 58, 0.35), transparent);
          opacity: 0.75;
        }

        .recipe-module-card:hover {
          transform: translateY(-6px);
          border-color: rgba(214, 161, 58, 0.38);
          box-shadow: 0 34px 90px rgba(11, 15, 16, 0.15);
        }

        .recipe-module-icon {
          width: 58px;
          height: 58px;
          display: grid;
          place-items: center;
          border-radius: 20px;
          border: 1px solid rgba(214, 161, 58, 0.28);
          background:
            radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.72), transparent 42%),
            linear-gradient(135deg, rgba(240, 185, 74, 0.28), rgba(214, 161, 58, 0.12));
          color: #9b6a20;
          font-size: 30px;
          font-weight: 950;
          box-shadow: 0 16px 34px rgba(214, 161, 58, 0.16);
        }

        .recipe-module-card span {
          color: #9b6a20;
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.14em;
          text-transform: uppercase;
        }

        .recipe-module-card h3 {
          margin: 0;
          color: #171d1f;
          font-size: clamp(24px, 2.5vw, 36px);
          line-height: 0.98;
          letter-spacing: -0.06em;
        }

        .recipe-module-card p {
          margin: 0;
          color: rgba(23, 29, 31, 0.68);
          font-size: 13.5px;
          line-height: 1.65;
          font-weight: 650;
        }

        .recipe-module-action {
          min-height: 46px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 0 14px;
          border-radius: 16px;
          border: 1px solid rgba(214, 161, 58, 0.24);
          background: rgba(255, 255, 255, 0.76);
        }

        .recipe-module-action strong,
        .recipe-module-action b {
          color: #9b6a20;
          font-size: 13px;
          font-weight: 950;
        }

        .recipe-categories-panel .myrecipebook-grid {
          margin-top: 0;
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

        @media (prefers-reduced-motion: reduce) {
          .myrecipebook-page--revealed {
            animation: none !important;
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
        }
      `}</style>
    </main>
  );
}