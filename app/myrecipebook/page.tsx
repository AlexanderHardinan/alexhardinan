// app/myrecipebook/page.tsx
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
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
const ACCESS_SESSION_KEY = 'myrecipebook:access-granted:v1';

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
  const router = useRouter();

  const correctPassword = 'TH9999';

  useEffect(() => {
    if (sessionStorage.getItem(ACCESS_SESSION_KEY) === 'true') {
      setAccessGranted(true);
    }
  }, []);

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
    if (password.trim() === correctPassword) {
      sessionStorage.setItem(ACCESS_SESSION_KEY, 'true');
      setAccessGranted(true);
    } else {
      alert('Incorrect password. Please try again.');
    }
  }

  function lockDashboard() {
    sessionStorage.removeItem('myrecipebook:access-granted:v1');
    sessionStorage.removeItem('myrecipebook:access');
    sessionStorage.removeItem('recipebook-unlocked');
    sessionStorage.removeItem('myrecipebook:unlocked-categories:v1');

    setAccessGranted(false);
    setPassword('');
    setActiveCategoryId(null);
    setUnlockedCategoryIds([]);
    window.location.href = '/myrecipebook';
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
      <main className="myrecipebook-auth">
        <h1 className="title myrecipebook-auth__title">My Recipe Book</h1>

        <input
          type="password"
          placeholder="Enter Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="myrecipebook-auth__input"
        />

        <button onClick={handleAccess} className="btn myrecipebook-auth__btn">
          Access
        </button>
      </main>
    );
  }

  return (
    <main className="myrecipebook-page">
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
                <button type="button" className="btn btn-ghost" onClick={lockDashboard}>
                  Lock Dashboard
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