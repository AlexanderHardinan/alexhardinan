'use client';

import Link from 'next/link';
import type { CSSProperties, MouseEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';

import { auth } from '../../../lib/firebase';
import {
  getLegacyMigrationOwner,
  migrateLegacyRecipeBookData,
  subscribeCostingRecords,
  subscribeRawMaterials,
  subscribeRecipes,
} from '../../../lib/myrecipebook-data';

type RawMaterial = {
  id: string;
  code: string;
  name: string;
  brand: string;
  supplier: string;
  purchasePrice: number;
  conversionQty: number;
  baseUom: 'gm' | 'ml' | 'pc';
  unitCost: number;
  status: 'Active' | 'Inactive';
  updatedAt: number;
};

type RecipeIngredient = {
  id: string;
  rawMaterialId: string;
  name: string;
  baseUom: 'gm' | 'ml' | 'pc';
  unitCost: number;
  qtyUsed: number;
  lineCost: number;
};

type Recipe = {
  id: string;
  code: string;
  name: string;
  cuisine: string;
  portionYield: number;
  createdBy: string;
  status: 'Draft' | 'Active' | 'Archived';
  ingredients: RecipeIngredient[];
  updatedAt: number;
};

type CostingRecord = {
  recipeId: string;
  markupPercent: number;
  manualSellingPrice: number;
  updatedAt: number;
};

type ActionToastVariant = 'navigation' | 'module' | 'dashboard';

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

function money(value: number) {
  return `₱${value.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function percent(value: number) {
  return `${value.toLocaleString('en-PH', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

function recipeTotalCost(recipe: Recipe) {
  return recipe.ingredients.reduce(
    (sum, item) => sum + (Number(item.lineCost) || 0),
    0,
  );
}

function recipePortionCost(recipe: Recipe) {
  return recipeTotalCost(recipe) / (Number(recipe.portionYield) || 1);
}

export default function RecipeDashboardPage() {
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [costingRecords, setCostingRecords] = useState<CostingRecord[]>([]);

  const [userId, setUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [materialsLoaded, setMaterialsLoaded] = useState(false);
  const [recipesLoaded, setRecipesLoaded] = useState(false);
  const [costingLoaded, setCostingLoaded] = useState(false);

  const [search, setSearch] = useState('');
  const [actionToast, setActionToast] = useState<ActionToast | null>(null);
  const [clickBurst, setClickBurst] = useState<ClickBurst | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const actionTimerRef = useRef<number | null>(null);

  const router = useRouter();

  useEffect(() => {
    let unsubscribeMaterials: (() => void) | null = null;
    let unsubscribeRecipes: (() => void) | null = null;
    let unsubscribeCosting: (() => void) | null = null;

    let active = true;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeMaterials) {
        unsubscribeMaterials();
        unsubscribeMaterials = null;
      }

      if (unsubscribeRecipes) {
        unsubscribeRecipes();
        unsubscribeRecipes = null;
      }

      if (unsubscribeCosting) {
        unsubscribeCosting();
        unsubscribeCosting = null;
      }

      setRawMaterials([]);
      setRecipes([]);
      setCostingRecords([]);

      setUserId(user?.uid ?? null);
      setAuthReady(true);

      setMaterialsLoaded(false);
      setRecipesLoaded(false);
      setCostingLoaded(false);

      setSearch('');

      if (!user) {
        router.replace('/myrecipebook');
        return;
      }

      const authenticatedUid = user.uid;

      void (async () => {
        try {
          const legacyOwner = getLegacyMigrationOwner();

          if (!legacyOwner || legacyOwner === authenticatedUid) {
            await migrateLegacyRecipeBookData(authenticatedUid);
          }

          if (!active || auth.currentUser?.uid !== authenticatedUid) {
            return;
          }

          unsubscribeMaterials = subscribeRawMaterials<RawMaterial>(
            authenticatedUid,
            (items) => {
              if (!active || auth.currentUser?.uid !== authenticatedUid) {
                return;
              }

              const sortedItems = [...items].sort(
                (a, b) =>
                  (Number(b.updatedAt) || 0) -
                  (Number(a.updatedAt) || 0),
              );

              setRawMaterials(sortedItems);
              setMaterialsLoaded(true);
            },
            (error) => {
              console.error(
                'Dashboard Raw Materials realtime subscription failed:',
                error,
              );

              if (active && auth.currentUser?.uid === authenticatedUid) {
                alert(
                  'Unable to load your Raw Materials from Firebase. Please check your connection and Firebase permissions.',
                );
              }
            },
          );

          unsubscribeRecipes = subscribeRecipes<Recipe>(
            authenticatedUid,
            (items) => {
              if (!active || auth.currentUser?.uid !== authenticatedUid) {
                return;
              }

              const sortedItems = [...items].sort(
                (a, b) =>
                  (Number(b.updatedAt) || 0) -
                  (Number(a.updatedAt) || 0),
              );

              setRecipes(sortedItems);
              setRecipesLoaded(true);
            },
            (error) => {
              console.error(
                'Dashboard Recipes realtime subscription failed:',
                error,
              );

              if (active && auth.currentUser?.uid === authenticatedUid) {
                alert(
                  'Unable to load your Recipes from Firebase. Please check your connection and Firebase permissions.',
                );
              }
            },
          );

          unsubscribeCosting = subscribeCostingRecords<CostingRecord>(
            authenticatedUid,
            (items) => {
              if (!active || auth.currentUser?.uid !== authenticatedUid) {
                return;
              }

              setCostingRecords(items);
              setCostingLoaded(true);
            },
            (error) => {
              console.error(
                'Dashboard Recipe Costing realtime subscription failed:',
                error,
              );

              if (active && auth.currentUser?.uid === authenticatedUid) {
                alert(
                  'Unable to load your Recipe Costing records from Firebase. Please check your connection and Firebase permissions.',
                );
              }
            },
          );
        } catch (error) {
          console.error('Recipe Book migration failed:', error);

          if (active && auth.currentUser?.uid === authenticatedUid) {
            alert(
              'Unable to prepare your existing Recipe Book data for this account. Your browser data has not been deleted or changed.',
            );

            router.replace('/myrecipebook');
          }
        }
      })();
    });

    return () => {
      active = false;

      if (unsubscribeMaterials) {
        unsubscribeMaterials();
      }

      if (unsubscribeRecipes) {
        unsubscribeRecipes();
      }

      if (unsubscribeCosting) {
        unsubscribeCosting();
      }

      unsubscribeAuth();
    };
  }, [router]);

  useEffect(() => {
    return () => {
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

  const activeRecipes = useMemo(
    () => recipes.filter((recipe) => recipe.status === 'Active'),
    [recipes],
  );

  const activeRawMaterials = useMemo(
    () => rawMaterials.filter((item) => item.status === 'Active'),
    [rawMaterials],
  );

  const totalRecipeValue = useMemo(
    () =>
      recipes.reduce(
        (sum, recipe) => sum + recipeTotalCost(recipe),
        0,
      ),
    [recipes],
  );

  const totalRawValue = useMemo(
    () =>
      rawMaterials.reduce(
        (sum, item) => sum + (Number(item.purchasePrice) || 0),
        0,
      ),
    [rawMaterials],
  );

  const averagePortionCost = useMemo(() => {
    if (!recipes.length) return 0;

    return (
      recipes.reduce(
        (sum, recipe) => sum + recipePortionCost(recipe),
        0,
      ) / recipes.length
    );
  }, [recipes]);

  const averageFoodCost = useMemo(() => {
    const values = recipes
      .map((recipe) => {
        const costing = costingRecords.find(
          (item) => item.recipeId === recipe.id,
        );

        const portionCost = recipePortionCost(recipe);

        const suggested =
          portionCost +
          portionCost * ((costing?.markupPercent ?? 30) / 100);

        const sellingPrice =
          (costing?.manualSellingPrice ?? 0) > 0
            ? costing!.manualSellingPrice
            : suggested;

        return sellingPrice > 0
          ? (portionCost / sellingPrice) * 100
          : 0;
      })
      .filter(
        (value) =>
          Number.isFinite(value) && value > 0,
      );

    if (!values.length) return 0;

    return (
      values.reduce(
        (sum, value) => sum + value,
        0,
      ) / values.length
    );
  }, [recipes, costingRecords]);

  const averageMargin = useMemo(() => {
    const values = recipes
      .map((recipe) => {
        const costing = costingRecords.find(
          (item) => item.recipeId === recipe.id,
        );

        const portionCost = recipePortionCost(recipe);

        const suggested =
          portionCost +
          portionCost * ((costing?.markupPercent ?? 30) / 100);

        const sellingPrice =
          (costing?.manualSellingPrice ?? 0) > 0
            ? costing!.manualSellingPrice
            : suggested;

        const profit =
          sellingPrice - portionCost;

        return sellingPrice > 0
          ? (profit / sellingPrice) * 100
          : 0;
      })
      .filter(
        (value) =>
          Number.isFinite(value) && value > 0,
      );

    if (!values.length) return 0;

    return (
      values.reduce(
        (sum, value) => sum + value,
        0,
      ) / values.length
    );
  }, [recipes, costingRecords]);

  const mostExpensiveRecipes = useMemo(
    () =>
      [...recipes]
        .sort(
          (a, b) =>
            recipeTotalCost(b) -
            recipeTotalCost(a),
        )
        .slice(0, 5),
    [recipes],
  );

  const lowMarginRecipes = useMemo(
    () =>
      recipes
        .map((recipe) => {
          const costing =
            costingRecords.find(
              (item) =>
                item.recipeId ===
                recipe.id,
            );

          const portionCost =
            recipePortionCost(recipe);

          const suggested =
            portionCost +
            portionCost *
              ((costing?.markupPercent ??
                30) /
                100);

          const sellingPrice =
            (costing?.manualSellingPrice ??
              0) > 0
              ? costing!
                  .manualSellingPrice
              : suggested;

          const profit =
            sellingPrice -
            portionCost;

          const margin =
            sellingPrice > 0
              ? (profit /
                  sellingPrice) *
                100
              : 0;

          return {
            recipe,
            margin,
          };
        })
        .filter(
          (item) =>
            item.margin > 0 &&
            item.margin < 35,
        )
        .slice(0, 6),
    [recipes, costingRecords],
  );

  const recentRecipes = useMemo(
    () =>
      [...recipes]
        .sort(
          (a, b) =>
            b.updatedAt -
            a.updatedAt,
        )
        .slice(0, 6),
    [recipes],
  );

  const filteredResults = useMemo(() => {
    const q =
      search.trim().toLowerCase();

    if (!q) return [];

    const recipeMatches = recipes
      .filter((recipe) =>
        [
          recipe.name,
          recipe.code,
          recipe.cuisine,
          recipe.status,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 5);

    const materialMatches =
      rawMaterials
        .filter((item) =>
          [
            item.name,
            item.code,
            item.supplier,
            item.brand,
          ]
            .join(' ')
            .toLowerCase()
            .includes(q),
        )
        .slice(0, 5);

    return [
      ...recipeMatches.map(
        (item) => ({
          type: 'Recipe',
          title: item.name,
          meta: item.cuisine,
        }),
      ),

      ...materialMatches.map(
        (item) => ({
          type: 'Raw Material',
          title: item.name,
          meta: item.supplier,
        }),
      ),
    ];
  }, [
    search,
    recipes,
    rawMaterials,
  ]);

  const moduleLinks: {
    label: string;
    href: string;
    text: string;
    motion:
      | 'gear'
      | 'chef'
      | 'money'
      | 'dashboard';
    icon: string;
  }[] = [
    {
      label: 'Raw Materials',
      href: '/myrecipebook/raw-materials',
      text: 'Product masterlist, suppliers, prices, and UOM control.',
      motion: 'gear',
      icon: '⚙',
    },
    {
      label: 'Recipe Cards',
      href: '/myrecipebook/recipes',
      text: 'Recipe information, linked ingredients, and costing base.',
      motion: 'chef',
      icon: '👨‍🍳',
    },
    {
      label: 'Recipe Costing',
      href: '/myrecipebook/recipe-costing',
      text: 'Markup, selling price, food cost percentage, and profit.',
      motion: 'money',
      icon: '₱',
    },
    {
      label: 'Dashboard Home',
      href: '/myrecipebook/dashboard',
      text: 'Return to the unlocked recipe system dashboard without opening the password gate.',
      motion: 'dashboard',
      icon: '⌂',
    },
  ];

  function getPointerPosition(
    event: MouseEvent<HTMLElement>,
  ) {
    const rect =
      event.currentTarget.getBoundingClientRect();

    return {
      x:
        event.clientX ||
        rect.left +
          rect.width / 2,
      y:
        event.clientY ||
        rect.top +
          rect.height / 2,
    };
  }

  function getToastMessage(
    variant: ActionToastVariant,
  ) {
    if (variant === 'navigation') {
      return 'Opening linked recipe module...';
    }

    if (variant === 'module') {
      return 'Opening management panel...';
    }

    return 'Staying inside the unlocked dashboard.';
  }

  function triggerClickFeedback(
    event: MouseEvent<HTMLElement>,
    label: string,
    variant: ActionToastVariant = 'module',
  ) {
    const { x, y } =
      getPointerPosition(event);

    const id = Date.now();

    if (toastTimerRef.current) {
      window.clearTimeout(
        toastTimerRef.current,
      );
    }

    if (burstTimerRef.current) {
      window.clearTimeout(
        burstTimerRef.current,
      );
    }

    setClickBurst({
      id,
      x,
      y,
    });

    setActionToast({
      id,
      label,
      variant,
      message:
        getToastMessage(variant),
    });

    burstTimerRef.current =
      window.setTimeout(() => {
        setClickBurst(
          (current) =>
            current?.id === id
              ? null
              : current,
        );
      }, 980);

    toastTimerRef.current =
      window.setTimeout(() => {
        setActionToast(
          (current) =>
            current?.id === id
              ? null
              : current,
        );
      }, 1550);
  }

  function runAnimatedNavigation(
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
    label: string,
    variant: ActionToastVariant = 'navigation',
  ) {
    event.preventDefault();

    triggerClickFeedback(
      event,
      label,
      variant,
    );

    if (actionTimerRef.current) {
      window.clearTimeout(
        actionTimerRef.current,
      );
    }

    actionTimerRef.current =
      window.setTimeout(() => {
        router.push(href);
      }, 520);
  }

  function renderActionFeedback() {
    return (
      <>
        {clickBurst && (
          <div
            key={`burst-${clickBurst.id}`}
            className="dash-click-fireworks"
            style={
              {
                '--burst-x': `${clickBurst.x}px`,
                '--burst-y': `${clickBurst.y}px`,
              } as CSSProperties
            }
            aria-hidden="true"
          >
            {Array.from({
              length: 20,
            }).map(
              (_, index) => (
                <span
                  key={`${clickBurst.id}-${index}`}
                  style={
                    {
                      '--i': index,
                    } as CSSProperties
                  }
                />
              ),
            )}
          </div>
        )}

        {actionToast && (
          <div
            key={`toast-${actionToast.id}`}
            className={`dash-action-toast dash-action-toast--${actionToast.variant}`}
            role="status"
          >
            <div
              className="dash-action-toast__fireworks"
              aria-hidden="true"
            >
              {Array.from({
                length: 18,
              }).map(
                (_, index) => (
                  <span
                    key={`${actionToast.id}-toast-${index}`}
                    style={
                      {
                        '--i':
                          index,
                      } as CSSProperties
                    }
                  />
                ),
              )}
            </div>

            <div
              className="dash-action-toast__icon"
              aria-hidden="true"
            >
              {actionToast.variant ===
              'dashboard'
                ? '⌂'
                : actionToast.variant ===
                    'navigation'
                  ? '→'
                  : '✦'}
            </div>

            <div className="dash-action-toast__copy">
              <strong>
                {actionToast.label}
              </strong>

              <p>
                {actionToast.message}
              </p>
            </div>
          </div>
        )}
      </>
    );
  }

  if (
    !authReady ||
    !userId ||
    !materialsLoaded ||
    !recipesLoaded ||
    !costingLoaded
  ) {
    return null;
  }

  return (
    <main className="dashboard-page">
      <section className="dashboard-hero">
        <div>
          <p className="dash-eyebrow">
            Recipe System
          </p>

          <h1>Dashboard</h1>

          <p>
            Commercial recipe control center for raw materials, recipe cards,
            costing, and reports.
          </p>
        </div>

        <div className="dashboard-actions">
          <Link
            href="/myrecipebook/dashboard"
            className="dash-link dash-ui-button dash-ui-button--dashboard"
            onClick={(event) =>
              runAnimatedNavigation(
                event,
                '/myrecipebook/dashboard',
                'Dashboard',
                'dashboard',
              )
            }
          >
            <span
              className="dash-ui-button__icon"
              aria-hidden="true"
            >
              ⌂
            </span>

            <span className="dash-ui-button__text">
              Dashboard
            </span>

            <span
              className="dash-ui-button__arrow"
              aria-hidden="true"
            >
              ←
            </span>
          </Link>

          <Link
            href="/myrecipebook/raw-materials"
            className="dash-primary dash-ui-button dash-ui-button--gear"
            onClick={(event) =>
              runAnimatedNavigation(
                event,
                '/myrecipebook/raw-materials',
                'Raw Materials',
                'navigation',
              )
            }
          >
            <span
              className="dash-ui-button__icon"
              aria-hidden="true"
            >
              ⚙
            </span>

            <span className="dash-ui-button__text">
              Add Raw Material
            </span>

            <span
              className="dash-ui-button__arrow"
              aria-hidden="true"
            >
              →
            </span>
          </Link>

          <Link
            href="/myrecipebook/recipes"
            className="dash-primary dash-ui-button dash-ui-button--chef"
            onClick={(event) =>
              runAnimatedNavigation(
                event,
                '/myrecipebook/recipes',
                'Recipe Cards',
                'navigation',
              )
            }
          >
            <span
              className="dash-ui-button__icon"
              aria-hidden="true"
            >
              👨‍🍳
            </span>

            <span className="dash-ui-button__text">
              Add Recipe
            </span>

            <span
              className="dash-ui-button__arrow"
              aria-hidden="true"
            >
              →
            </span>
          </Link>
        </div>
      </section>

      <section className="dash-search-panel">
        <input
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
          placeholder="Search recipes, products, suppliers..."
        />

        {filteredResults.length >
          0 && (
          <div className="dash-search-results">
            {filteredResults.map(
              (item, index) => (
                <article
                  key={`${item.type}-${item.title}-${index}`}
                >
                  <span>
                    {item.type}
                  </span>

                  <strong>
                    {item.title}
                  </strong>

                  <p>
                    {item.meta ||
                      '—'}
                  </p>
                </article>
              ),
            )}
          </div>
        )}
      </section>

      <section className="dash-kpis">
        <article>
          <span>
            Raw Materials
          </span>

          <strong>
            {rawMaterials.length}
          </strong>

          <p>
            {
              activeRawMaterials.length
            }{' '}
            active
          </p>
        </article>

        <article>
          <span>
            Total Recipes
          </span>

          <strong>
            {recipes.length}
          </strong>

          <p>
            {activeRecipes.length}{' '}
            active
          </p>
        </article>

        <article>
          <span>
            Total Raw Value
          </span>

          <strong>
            {money(totalRawValue)}
          </strong>

          <p>purchase value</p>
        </article>

        <article>
          <span>
            Total Recipe Value
          </span>

          <strong>
            {money(
              totalRecipeValue,
            )}
          </strong>

          <p>ingredient cost</p>
        </article>

        <article>
          <span>
            Average Portion Cost
          </span>

          <strong>
            {money(
              averagePortionCost,
            )}
          </strong>

          <p>recipe average</p>
        </article>

        <article>
          <span>
            Average Cost %
          </span>

          <strong>
            {percent(
              averageFoodCost,
            )}
          </strong>

          <p>selling analysis</p>
        </article>

        <article>
          <span>
            Average Margin
          </span>

          <strong>
            {percent(
              averageMargin,
            )}
          </strong>

          <p>gross margin</p>
        </article>

        <article>
          <span>
            Costing Records
          </span>

          <strong>
            {costingRecords.length}
          </strong>

          <p>saved records</p>
        </article>
      </section>

      <section className="module-grid">
        {moduleLinks.map(
          (item, index) => (
            <Link
              key={item.href}
              href={item.href}
              className={`module-card module-card--${item.motion}`}
              onClick={(event) =>
                runAnimatedNavigation(
                  event,
                  item.href,
                  item.label,
                  item.href ===
                    '/myrecipebook/dashboard'
                    ? 'dashboard'
                    : 'module',
                )
              }
            >
              <span
                className={`module-live-icon module-live-icon--${item.motion}`}
                aria-hidden="true"
              >
                {item.icon}
              </span>

              <span className="module-card__index">
                {String(
                  index + 1,
                ).padStart(
                  2,
                  '0',
                )}
              </span>

              <h2>
                {item.label}
              </h2>

              <p>
                {item.text}
              </p>

              <span
                className="module-motion-footer"
                aria-hidden="true"
              >
                <span>
                  Open
                </span>

                <strong>
                  →
                </strong>
              </span>
            </Link>
          ),
        )}
      </section>

      <section className="dash-board-grid">
        <article className="dash-panel">
          <div className="dash-panel-head">
            <p className="dash-eyebrow">
              Cost Risk
            </p>

            <h2>
              Low Margin Recipes
            </h2>
          </div>

          <div className="dash-list">
            {lowMarginRecipes.map(
              (item) => (
                <div
                  key={
                    item.recipe.id
                  }
                >
                  <strong>
                    {
                      item.recipe
                        .name
                    }
                  </strong>

                  <span>
                    {percent(
                      item.margin,
                    )}
                  </span>
                </div>
              ),
            )}

            {lowMarginRecipes.length ===
              0 && (
              <p className="dash-empty">
                No low margin recipes found.
              </p>
            )}
          </div>
        </article>

        <article className="dash-panel">
          <div className="dash-panel-head">
            <p className="dash-eyebrow">
              Recipe Cost
            </p>

            <h2>
              Most Expensive
            </h2>
          </div>

          <div className="dash-list">
            {mostExpensiveRecipes.map(
              (recipe) => (
                <div
                  key={recipe.id}
                >
                  <strong>
                    {recipe.name}
                  </strong>

                  <span>
                    {money(
                      recipeTotalCost(
                        recipe,
                      ),
                    )}
                  </span>
                </div>
              ),
            )}

            {mostExpensiveRecipes.length ===
              0 && (
              <p className="dash-empty">
                No recipes available.
              </p>
            )}
          </div>
        </article>

        <article className="dash-panel dash-panel--wide">
          <div className="dash-panel-head">
            <p className="dash-eyebrow">
              Recent
            </p>

            <h2>
              Recent Recipes
            </h2>
          </div>

          <div className="dash-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>
                    Recipe
                  </th>

                  <th>
                    Status
                  </th>

                  <th>
                    Ingredients
                  </th>

                  <th>
                    Total Cost
                  </th>

                  <th>
                    Cost / Portion
                  </th>
                </tr>
              </thead>

              <tbody>
                {recentRecipes.map(
                  (recipe) => (
                    <tr
                      key={
                        recipe.id
                      }
                    >
                      <td>
                        <strong>
                          {
                            recipe.name
                          }
                        </strong>

                        <span>
                          {
                            recipe.code
                          }
                        </span>
                      </td>

                      <td>
                        {
                          recipe.status
                        }
                      </td>

                      <td>
                        {
                          recipe
                            .ingredients
                            .length
                        }
                      </td>

                      <td>
                        {money(
                          recipeTotalCost(
                            recipe,
                          ),
                        )}
                      </td>

                      <td>
                        {money(
                          recipePortionCost(
                            recipe,
                          ),
                        )}
                      </td>
                    </tr>
                  ),
                )}

                {recentRecipes.length ===
                  0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="dash-empty-cell"
                    >
                      No recent recipes found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      {renderActionFeedback()}

      <style jsx global>{`
        .dashboard-page {
          width: min(1440px, calc(100% - 32px));
          margin: 0 auto;
          padding: 112px 0 64px;
          color: #171d1f;
        }

        .dashboard-hero,
        .dash-search-panel,
        .dash-kpis article,
        .module-card,
        .dash-panel {
          border: 1px solid rgba(214, 161, 58, 0.18);
          background: rgba(255, 255, 255, 0.78);
          box-shadow: 0 22px 70px rgba(11, 15, 16, 0.1);
          backdrop-filter: blur(16px);
        }

        .dashboard-hero {
          display: flex;
          justify-content: space-between;
          gap: 20px;
          align-items: flex-end;
          margin-bottom: 18px;
          padding: clamp(28px, 5vw, 56px);
          border-radius: 34px;
          background:
            radial-gradient(
              circle at 14% 12%,
              rgba(240, 185, 74, 0.18),
              transparent 34%
            ),
            radial-gradient(
              circle at 84% 24%,
              rgba(255, 200, 90, 0.14),
              transparent 30%
            ),
            rgba(255, 255, 255, 0.78);
        }

        .dash-eyebrow {
          margin: 0 0 10px;
          color: #9b6a20;
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.18em;
          text-transform: uppercase;
        }

        .dashboard-hero h1,
        .module-card h2,
        .dash-panel h2 {
          margin: 0;
          color: #171d1f;
          letter-spacing: -0.07em;
        }

        .dashboard-hero h1 {
          font-size: clamp(48px, 8vw, 112px);
          line-height: 0.86;
        }

        .dashboard-hero p:not(.dash-eyebrow) {
          max-width: 720px;
          margin: 18px 0 0;
          color: rgba(23, 29, 31, 0.68);
          font-size: 15px;
          line-height: 1.7;
          font-weight: 650;
        }

        .dashboard-actions {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          justify-content: flex-end;
        }

        .dash-link,
        .dash-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 58px;
          padding: 0 18px;
          border-radius: 999px;
          border: 1px solid rgba(214, 161, 58, 0.22);
          cursor: pointer;
          text-decoration: none;
          color: #171d1f;
          background: rgba(255, 255, 255, 0.78);
          font-size: 13px;
          font-weight: 900;
        }

        .dash-primary {
          background: linear-gradient(135deg, #f0b94a, #d6a13a);
          box-shadow: 0 12px 34px rgba(214, 161, 58, 0.22);
        }

        .dash-ui-button,
        .module-card {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          transform: translate3d(0, 0, 0);
          transform-origin: center;
          transition:
            transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 220ms cubic-bezier(0.22, 1, 0.36, 1),
            border-color 220ms ease,
            filter 220ms ease,
            background 220ms ease;
        }

        .dash-ui-button::before,
        .module-card::before {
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

        .dash-ui-button::after,
        .module-card::after {
          content: '';
          position: absolute;
          inset: 0;
          z-index: 0;
          opacity: 0;
          background:
            radial-gradient(
              circle at 18% 10%,
              rgba(240, 185, 74, 0.22),
              transparent 30%
            ),
            radial-gradient(
              circle at 88% 14%,
              rgba(255, 255, 255, 0.42),
              transparent 32%
            );
          transition: opacity 220ms ease;
          pointer-events: none;
        }

        .dash-ui-button:hover,
        .module-card:hover {
          transform: translateY(-8px) scale(1.025);
          border-color: rgba(214, 161, 58, 0.48);
          filter: saturate(1.12);
          box-shadow:
            0 34px 90px rgba(11, 15, 16, 0.16),
            0 12px 34px rgba(214, 161, 58, 0.24);
        }

        .dash-ui-button:hover::before,
        .module-card:hover::before {
          opacity: 1;
          animation: dashPremiumSweep 760ms ease forwards;
        }

        .dash-ui-button:hover::after,
        .module-card:hover::after {
          opacity: 1;
        }

        .dash-ui-button:active,
        .module-card:active {
          transform: scale(0.95);
        }

        .dash-ui-button__icon,
        .dash-ui-button__text,
        .dash-ui-button__arrow {
          position: relative;
          z-index: 3;
        }

        .dash-ui-button__icon {
          width: 42px;
          height: 42px;
          display: grid;
          place-items: center;
          flex: 0 0 42px;
          border-radius: 999px;
          background:
            radial-gradient(
              circle at 30% 20%,
              rgba(255, 255, 255, 0.92),
              transparent 44%
            ),
            linear-gradient(
              135deg,
              rgba(240, 185, 74, 0.95),
              rgba(214, 161, 58, 0.88)
            );
          border: 1px solid rgba(155, 106, 32, 0.24);
          box-shadow:
            0 12px 26px rgba(155, 106, 32, 0.26),
            inset 0 1px 0 rgba(255, 255, 255, 0.8);
          font-size: 22px;
          line-height: 1;
          transition:
            transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 260ms ease;
        }

        .dash-ui-button:hover .dash-ui-button__icon {
          transform: translateY(-5px) rotate(-6deg) scale(1.12);
          box-shadow:
            0 18px 38px rgba(214, 161, 58, 0.3),
            inset 0 1px 0 rgba(255, 255, 255, 0.85);
        }

        .dash-ui-button--gear:hover .dash-ui-button__icon {
          animation: dashGearSpin 820ms linear infinite;
        }

        .dash-ui-button--chef:hover .dash-ui-button__icon {
          animation: dashChefLift 860ms ease-in-out infinite;
        }

        .dash-ui-button__arrow {
          display: inline-grid;
          place-items: center;
          width: 28px;
          height: 28px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.72);
          transition: transform 220ms ease;
        }

        .dash-ui-button:hover .dash-ui-button__arrow {
          transform: translateX(7px) scale(1.12);
        }

        .dash-search-panel {
          position: relative;
          padding: 18px;
          border-radius: 28px;
          margin-bottom: 18px;
        }

        .dash-search-panel input {
          width: 100%;
          border: 1px solid rgba(23, 29, 31, 0.14);
          border-radius: 18px;
          padding: 15px 16px;
          color: #171d1f;
          background: rgba(255, 255, 255, 0.88);
          font-size: 15px;
          outline: none;
          transition:
            border-color 160ms ease,
            box-shadow 160ms ease,
            transform 160ms ease,
            background 160ms ease;
        }

        .dash-search-panel input:focus {
          border-color: rgba(214, 161, 58, 0.58);
          box-shadow: 0 0 0 4px rgba(214, 161, 58, 0.12);
          transform: translateY(-1px);
          background: rgba(255, 255, 255, 0.96);
        }

        .dash-search-results {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 10px;
          margin-top: 14px;
        }

        .dash-search-results article {
          padding: 14px;
          border-radius: 18px;
          background: rgba(255, 255, 255, 0.7);
          border: 1px solid rgba(214, 161, 58, 0.12);
          transition:
            transform 200ms ease,
            box-shadow 200ms ease,
            border-color 200ms ease;
        }

        .dash-search-results article:hover {
          transform: translateY(-4px);
          border-color: rgba(214, 161, 58, 0.3);
          box-shadow: 0 18px 46px rgba(11, 15, 16, 0.1);
        }

        .dash-search-results span,
        .dash-kpis span {
          display: block;
          color: rgba(23, 29, 31, 0.58);
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .dash-search-results strong {
          display: block;
          margin-top: 7px;
          color: #171d1f;
          font-size: 14px;
          font-weight: 900;
        }

        .dash-search-results p {
          margin: 5px 0 0;
          color: rgba(23, 29, 31, 0.55);
          font-size: 12px;
        }

        .dash-kpis {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 18px;
        }

        .dash-kpis article {
          padding: 18px;
          border-radius: 22px;
          transition:
            transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 220ms ease,
            border-color 220ms ease;
        }

        .dash-kpis article:hover {
          transform: translateY(-5px);
          border-color: rgba(214, 161, 58, 0.34);
          box-shadow:
            0 26px 76px rgba(11, 15, 16, 0.13),
            0 10px 26px rgba(214, 161, 58, 0.15);
        }

        .dash-kpis strong {
          display: block;
          margin-top: 8px;
          color: #171d1f;
          font-size: clamp(24px, 2.8vw, 38px);
          line-height: 1;
          font-weight: 950;
          letter-spacing: -0.06em;
        }

        .dash-kpis p {
          margin: 8px 0 0;
          color: rgba(23, 29, 31, 0.54);
          font-size: 12px;
          font-weight: 700;
        }

        .module-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 18px;
        }

        .module-card {
          min-height: 250px;
          position: relative;
          padding: 22px;
          padding-right: 120px;
          border-radius: 26px;
          text-decoration: none;
          color: inherit;
        }

        .module-live-icon {
          position: absolute;
          right: 18px;
          top: 18px;
          z-index: 4;
          width: 82px;
          height: 82px;
          display: grid;
          place-items: center;
          border-radius: 26px;
          background:
            radial-gradient(
              circle at 30% 20%,
              rgba(255, 255, 255, 0.92),
              transparent 45%
            ),
            linear-gradient(
              135deg,
              rgba(240, 185, 74, 0.96),
              rgba(214, 161, 58, 0.88)
            );
          border: 1px solid rgba(155, 106, 32, 0.26);
          box-shadow:
            0 18px 38px rgba(155, 106, 32, 0.25),
            inset 0 1px 0 rgba(255, 255, 255, 0.8);
          font-size: 42px;
          line-height: 1;
          transition:
            transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 260ms ease;
        }

        .module-card:hover .module-live-icon {
          transform: translateY(-8px) rotate(-6deg) scale(1.12);
          box-shadow:
            0 20px 46px rgba(214, 161, 58, 0.3),
            inset 0 1px 0 rgba(255, 255, 255, 0.85);
        }

        .module-card--gear:hover .module-live-icon {
          animation: dashGearSpin 820ms linear infinite;
        }

        .module-card--chef:hover .module-live-icon {
          animation: dashChefLift 860ms ease-in-out infinite;
        }

        .module-card--money:hover .module-live-icon {
          animation: dashCostPulse 760ms ease-in-out infinite;
        }

        .module-card--dashboard:hover .module-live-icon {
          animation: dashHomeLift 860ms ease-in-out infinite;
        }

        .module-card__index {
          position: relative;
          z-index: 3;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          height: 28px;
          min-width: 42px;
          margin-bottom: 14px;
          padding: 0 11px;
          border-radius: 999px;
          color: #171d1f;
          background: linear-gradient(135deg, #f0b94a, #d6a13a);
          box-shadow: 0 10px 24px rgba(214, 161, 58, 0.24);
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.08em;
        }

        .module-card h2 {
          position: relative;
          z-index: 3;
          font-size: clamp(23px, 2.5vw, 36px);
          line-height: 0.98;
        }

        .module-card p {
          position: relative;
          z-index: 3;
          margin: 12px 0 0;
          color: rgba(23, 29, 31, 0.68);
          font-size: 13.5px;
          line-height: 1.6;
          font-weight: 650;
        }

        .module-motion-footer {
          position: absolute;
          left: 22px;
          right: 22px;
          bottom: 18px;
          z-index: 4;
          display: flex;
          align-items: center;
          justify-content: space-between;
          min-height: 40px;
          padding: 0 14px;
          border-radius: 999px;
          color: #171d1f;
          background: rgba(255, 255, 255, 0.74);
          border: 1px solid rgba(214, 161, 58, 0.22);
          box-shadow: 0 10px 24px rgba(214, 161, 58, 0.16);
          font-size: 12px;
          font-weight: 950;
          transition:
            transform 220ms ease,
            background 220ms ease,
            box-shadow 220ms ease;
        }

        .module-card:hover .module-motion-footer {
          transform: translateX(6px);
          background: rgba(255, 255, 255, 0.92);
          box-shadow: 0 12px 28px rgba(214, 161, 58, 0.18);
        }

        .module-motion-footer strong {
          font-size: 22px;
          line-height: 1;
          transition: transform 220ms ease;
        }

        .module-card:hover .module-motion-footer strong {
          transform: translateX(8px);
        }

        .dash-board-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        .dash-panel {
          padding: clamp(18px, 3vw, 30px);
          border-radius: 34px;
          transition:
            transform 220ms ease,
            box-shadow 220ms ease,
            border-color 220ms ease;
        }

        .dash-panel:hover {
          transform: translateY(-4px);
          border-color: rgba(214, 161, 58, 0.3);
          box-shadow: 0 28px 82px rgba(11, 15, 16, 0.14);
        }

        .dash-panel--wide {
          grid-column: span 2;
        }

        .dash-panel-head {
          margin-bottom: 18px;
        }

        .dash-panel h2 {
          font-size: clamp(30px, 4vw, 58px);
          line-height: 0.94;
        }

        .dash-list {
          display: grid;
          gap: 10px;
        }

        .dash-list div {
          display: flex;
          justify-content: space-between;
          gap: 14px;
          padding: 14px;
          border-radius: 18px;
          border: 1px solid rgba(214, 161, 58, 0.12);
          background: rgba(255, 255, 255, 0.72);
        }

        .dash-list strong {
          color: #171d1f;
          font-size: 14px;
          font-weight: 900;
        }

        .dash-list span {
          color: #9b6a20;
          font-size: 13px;
          font-weight: 950;
        }

        .dash-empty,
        .dash-empty-cell {
          color: rgba(23, 29, 31, 0.58);
          font-size: 14px;
          font-weight: 700;
        }

        .dash-table-wrap {
          overflow-x: auto;
        }

        table {
          width: 100%;
          min-width: 900px;
          border-collapse: separate;
          border-spacing: 0 10px;
        }

        th {
          padding: 8px 12px;
          color: rgba(23, 29, 31, 0.56);
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.08em;
          text-align: left;
          text-transform: uppercase;
        }

        td {
          padding: 14px 12px;
          background: rgba(255, 255, 255, 0.72);
          border-top: 1px solid rgba(214, 161, 58, 0.12);
          border-bottom: 1px solid rgba(214, 161, 58, 0.12);
          color: rgba(23, 29, 31, 0.76);
          font-size: 13.5px;
          font-weight: 650;
          vertical-align: top;
        }

        td:first-child {
          border-left: 1px solid rgba(214, 161, 58, 0.12);
          border-radius: 18px 0 0 18px;
        }

        td:last-child {
          border-right: 1px solid rgba(214, 161, 58, 0.12);
          border-radius: 0 18px 18px 0;
        }

        td strong {
          display: block;
          color: #171d1f;
          font-size: 14px;
          font-weight: 900;
        }

        td span {
          display: block;
          margin-top: 4px;
          color: rgba(23, 29, 31, 0.52);
          font-size: 12px;
        }

        .dash-action-toast {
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
            radial-gradient(
              circle at 16% 0%,
              rgba(240, 185, 74, 0.26),
              transparent 42%
            ),
            rgba(255, 255, 255, 0.94);
          box-shadow:
            0 28px 90px rgba(11, 15, 16, 0.22),
            0 0 0 8px rgba(214, 161, 58, 0.08);
          backdrop-filter: blur(18px);
          animation: dashToastGrandEntrance 420ms
            cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .dash-action-toast__icon {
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
          animation: dashToastIconPop 780ms ease both;
        }

        .dash-action-toast__copy strong {
          display: block;
          color: #171d1f;
          font-size: 14px;
          font-weight: 950;
        }

        .dash-action-toast__copy p {
          margin: 4px 0 0;
          color: rgba(23, 29, 31, 0.62);
          font-size: 12px;
          font-weight: 750;
        }

        .dash-action-toast__fireworks {
          position: absolute;
          inset: 50% auto auto 50%;
          pointer-events: none;
        }

        .dash-action-toast__fireworks span {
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
          animation: dashToastFirework 900ms ease-out both;
        }

        .dash-click-fireworks {
          position: fixed;
          left: var(--burst-x);
          top: var(--burst-y);
          z-index: 2147483646;
          width: 1px;
          height: 1px;
          pointer-events: none;
        }

        .dash-click-fireworks span {
          --angle: calc(var(--i) * 18deg);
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
          animation: dashClickFirework 880ms ease-out both;
        }

        @keyframes dashPremiumSweep {
          from {
            transform: translateX(0) rotate(12deg);
          }

          to {
            transform: translateX(440%) rotate(12deg);
          }
        }

        @keyframes dashGearSpin {
          to {
            transform: translateY(-8px) rotate(354deg) scale(1.12);
          }
        }

        @keyframes dashChefLift {
          0%,
          100% {
            transform: translateY(-8px) rotate(-6deg) scale(1.12);
          }

          50% {
            transform: translateY(-12px) rotate(4deg) scale(1.16);
          }
        }

        @keyframes dashCostPulse {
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

        @keyframes dashHomeLift {
          0%,
          100% {
            transform: translateY(-8px) scale(1.12);
          }

          50% {
            transform: translateY(-12px) scale(1.18);
          }
        }

        @keyframes dashToastGrandEntrance {
          from {
            opacity: 0;
            transform: translateY(24px) scale(0.92);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes dashToastIconPop {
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

        @keyframes dashToastFirework {
          0% {
            opacity: 1;
            transform: rotate(var(--angle)) translateX(0) scale(1);
          }

          100% {
            opacity: 0;
            transform: rotate(var(--angle)) translateX(118px) scale(0.15);
          }
        }

        @keyframes dashClickFirework {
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

        @media (max-width: 1100px) {
          .dash-kpis,
          .module-grid,
          .dash-search-results {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .dashboard-hero {
            display: grid;
          }

          .dashboard-actions {
            justify-content: flex-start;
          }
        }

        @media (max-width: 760px) {
          .dashboard-page {
            width: min(100% - 24px, 1440px);
            padding-top: 96px;
          }

          .dash-kpis,
          .module-grid,
          .dash-search-results,
          .dash-board-grid {
            grid-template-columns: 1fr;
          }

          .dash-panel--wide {
            grid-column: auto;
          }

          .dashboard-hero,
          .dash-panel {
            border-radius: 28px;
          }

          .module-card {
            min-height: 240px;
            padding-right: 100px;
          }

          .module-live-icon {
            width: 68px;
            height: 68px;
            font-size: 34px;
          }

          .dash-action-toast {
            right: 14px;
            bottom: 14px;
            min-width: calc(100vw - 28px);
          }
        }
      `}</style>
    </main>
  );
}