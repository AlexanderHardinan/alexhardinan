'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

type RawMaterial = {
  id: string;
  code: string;
  name: string;
  category: string;
  brand: string;
  supplier: string;
  purchasePrice: number;
  conversionQty: number;
  baseUom: 'gm' | 'ml' | 'pc';
  unitCost: number;
  status: 'Active' | 'Inactive';
};

type RecipeIngredient = {
  id: string;
  rawMaterialId: string;
  name: string;
  category: string;
  baseUom: 'gm' | 'ml' | 'pc';
  unitCost: number;
  qtyUsed: number;
  lineCost: number;
};

type Recipe = {
  id: string;
  code: string;
  name: string;
  courseCategory: string;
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

const RAW_STORAGE_KEY = 'myrecipebook:raw-materials:v1';
const RECIPE_STORAGE_KEY = 'myrecipebook:recipes:v1';
const COSTING_STORAGE_KEY = 'myrecipebook:costing:v1';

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
  return recipe.ingredients.reduce((sum, item) => sum + (Number(item.lineCost) || 0), 0);
}

function recipePortionCost(recipe: Recipe) {
  return recipeTotalCost(recipe) / (Number(recipe.portionYield) || 1);
}

function LinkMotionBadge({
  type,
  size = 'small',
}: {
  type: 'runner' | 'gear' | 'chef' | 'costing';
  size?: 'small' | 'large';
}) {
  return (
    <span className={`link-motion-badge link-motion-badge--${type} link-motion-badge--${size}`} aria-hidden="true">
      <span className="link-motion-badge__orbit" />
      <span className="link-motion-badge__trail link-motion-badge__trail--one" />
      <span className="link-motion-badge__trail link-motion-badge__trail--two" />

      {type === 'gear' && (
        <span className="motion-gear">
          <span className="motion-gear__main">⚙</span>
          <span className="motion-gear__small">⚙</span>
        </span>
      )}

      {type === 'runner' && (
        <span className="motion-runner">
          <span className="motion-runner__hat" />
          <span className="motion-runner__head" />
          <span className="motion-runner__body" />
          <span className="motion-runner__arm motion-runner__arm--one" />
          <span className="motion-runner__arm motion-runner__arm--two" />
          <span className="motion-runner__leg motion-runner__leg--one" />
          <span className="motion-runner__leg motion-runner__leg--two" />
        </span>
      )}

      {type === 'chef' && (
        <span className="motion-chef">
          <span className="motion-chef__hat" />
          <span className="motion-chef__face" />
          <span className="motion-chef__book">
            <span className="motion-chef__book-page motion-chef__book-page--one" />
            <span className="motion-chef__book-page motion-chef__book-page--two" />
          </span>
        </span>
      )}

      {type === 'costing' && (
        <span className="motion-costing">
          <span className="motion-costing__currency">₱</span>
          <span className="motion-costing__screen" />
          <span className="motion-costing__keys" />
        </span>
      )}
    </span>
  );
}

export default function RecipeDashboardPage() {
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [costingRecords, setCostingRecords] = useState<CostingRecord[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RAW_STORAGE_KEY);
      if (raw) setRawMaterials(JSON.parse(raw));
    } catch {
      setRawMaterials([]);
    }

    try {
      const raw = localStorage.getItem(RECIPE_STORAGE_KEY);
      if (raw) setRecipes(JSON.parse(raw));
    } catch {
      setRecipes([]);
    }

    try {
      const raw = localStorage.getItem(COSTING_STORAGE_KEY);
      if (raw) setCostingRecords(JSON.parse(raw));
    } catch {
      setCostingRecords([]);
    }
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
    () => recipes.reduce((sum, recipe) => sum + recipeTotalCost(recipe), 0),
    [recipes],
  );

  const totalRawValue = useMemo(
    () => rawMaterials.reduce((sum, item) => sum + (Number(item.purchasePrice) || 0), 0),
    [rawMaterials],
  );

  const averagePortionCost = useMemo(() => {
    if (!recipes.length) return 0;
    return recipes.reduce((sum, recipe) => sum + recipePortionCost(recipe), 0) / recipes.length;
  }, [recipes]);

  const averageFoodCost = useMemo(() => {
    const values = recipes
      .map((recipe) => {
        const costing = costingRecords.find((item) => item.recipeId === recipe.id);
        const portionCost = recipePortionCost(recipe);
        const suggested = portionCost + portionCost * ((costing?.markupPercent ?? 30) / 100);
        const sellingPrice = (costing?.manualSellingPrice ?? 0) > 0 ? costing!.manualSellingPrice : suggested;

        return sellingPrice > 0 ? (portionCost / sellingPrice) * 100 : 0;
      })
      .filter((value) => Number.isFinite(value) && value > 0);

    if (!values.length) return 0;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }, [recipes, costingRecords]);

  const averageMargin = useMemo(() => {
    const values = recipes
      .map((recipe) => {
        const costing = costingRecords.find((item) => item.recipeId === recipe.id);
        const portionCost = recipePortionCost(recipe);
        const suggested = portionCost + portionCost * ((costing?.markupPercent ?? 30) / 100);
        const sellingPrice = (costing?.manualSellingPrice ?? 0) > 0 ? costing!.manualSellingPrice : suggested;
        const profit = sellingPrice - portionCost;

        return sellingPrice > 0 ? (profit / sellingPrice) * 100 : 0;
      })
      .filter((value) => Number.isFinite(value) && value > 0);

    if (!values.length) return 0;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }, [recipes, costingRecords]);

  const mostExpensiveRecipes = useMemo(
    () =>
      [...recipes]
        .sort((a, b) => recipeTotalCost(b) - recipeTotalCost(a))
        .slice(0, 5),
    [recipes],
  );

  const lowMarginRecipes = useMemo(
    () =>
      recipes
        .map((recipe) => {
          const costing = costingRecords.find((item) => item.recipeId === recipe.id);
          const portionCost = recipePortionCost(recipe);
          const suggested = portionCost + portionCost * ((costing?.markupPercent ?? 30) / 100);
          const sellingPrice = (costing?.manualSellingPrice ?? 0) > 0 ? costing!.manualSellingPrice : suggested;
          const profit = sellingPrice - portionCost;
          const margin = sellingPrice > 0 ? (profit / sellingPrice) * 100 : 0;

          return { recipe, margin };
        })
        .filter((item) => item.margin > 0 && item.margin < 35)
        .slice(0, 6),
    [recipes, costingRecords],
  );

  const recentRecipes = useMemo(
    () => [...recipes].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6),
    [recipes],
  );

  const filteredResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];

    const recipeMatches = recipes
      .filter((recipe) =>
        [recipe.name, recipe.code, recipe.courseCategory, recipe.cuisine, recipe.status]
          .join(' ')
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 5);

    const materialMatches = rawMaterials
      .filter((item) =>
        [item.name, item.code, item.category, item.supplier, item.brand]
          .join(' ')
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 5);

    return [
      ...recipeMatches.map((item) => ({ type: 'Recipe', title: item.name, meta: item.courseCategory })),
      ...materialMatches.map((item) => ({ type: 'Raw Material', title: item.name, meta: item.category })),
    ];
  }, [search, recipes, rawMaterials]);

  const moduleLinks: {
    label: string;
    href: string;
    text: string;
    motion: 'runner' | 'gear' | 'chef' | 'costing';
  }[] = [
    {
      label: 'Raw Materials',
      href: '/myrecipebook/raw-materials',
      text: 'Product masterlist, suppliers, prices, and UOM control.',
      motion: 'gear',
    },
    {
      label: 'Recipe Cards',
      href: '/myrecipebook/recipes',
      text: 'Recipe information, linked ingredients, and costing base.',
      motion: 'chef',
    },
    {
      label: 'Recipe Costing',
      href: '/myrecipebook/recipe-costing',
      text: 'Markup, selling price, food cost percentage, and profit.',
      motion: 'costing',
    },
    {
      label: 'Main Recipe Book',
      href: '/myrecipebook',
      text: 'Categories, recipe groups, and protected sections.',
      motion: 'runner',
    },
  ];

  return (
    <main className="dashboard-page">
      <section className="dashboard-hero">
        <div>
          <p className="dash-eyebrow">Recipe System</p>
          <h1>Dashboard</h1>
          <p>Commercial recipe control center for raw materials, recipe cards, costing, and reports.</p>
        </div>

        <div className="dashboard-actions">
          <Link href="/myrecipebook" className="dash-link dash-motion-link dash-motion-link--runner">
            <LinkMotionBadge type="runner" />
            <span className="dash-motion-label">Back</span>
          </Link>

          <Link href="/myrecipebook/raw-materials" className="dash-primary dash-motion-link dash-motion-link--gear">
            <LinkMotionBadge type="gear" />
            <span className="dash-motion-label">Add Raw Material</span>
          </Link>

          <Link href="/myrecipebook/recipes" className="dash-primary dash-motion-link dash-motion-link--chef">
            <LinkMotionBadge type="chef" />
            <span className="dash-motion-label">Add Recipe</span>
          </Link>
        </div>
      </section>

      <section className="dash-search-panel">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search recipes, products, suppliers, categories..."
        />

        {filteredResults.length > 0 && (
          <div className="dash-search-results">
            {filteredResults.map((item, index) => (
              <article key={`${item.type}-${item.title}-${index}`}>
                <span>{item.type}</span>
                <strong>{item.title}</strong>
                <p>{item.meta || '—'}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="dash-kpis">
        <article>
          <span>Raw Materials</span>
          <strong>{rawMaterials.length}</strong>
          <p>{activeRawMaterials.length} active</p>
        </article>

        <article>
          <span>Total Recipes</span>
          <strong>{recipes.length}</strong>
          <p>{activeRecipes.length} active</p>
        </article>

        <article>
          <span>Total Raw Value</span>
          <strong>{money(totalRawValue)}</strong>
          <p>purchase value</p>
        </article>

        <article>
          <span>Total Recipe Value</span>
          <strong>{money(totalRecipeValue)}</strong>
          <p>ingredient cost</p>
        </article>

        <article>
          <span>Average Portion Cost</span>
          <strong>{money(averagePortionCost)}</strong>
          <p>recipe average</p>
        </article>

        <article>
          <span>Average Cost %</span>
          <strong>{percent(averageFoodCost)}</strong>
          <p>selling analysis</p>
        </article>

        <article>
          <span>Average Margin</span>
          <strong>{percent(averageMargin)}</strong>
          <p>gross margin</p>
        </article>

        <article>
          <span>Costing Records</span>
          <strong>{costingRecords.length}</strong>
          <p>saved records</p>
        </article>
      </section>

      <section className="module-grid">
        {moduleLinks.map((item, index) => (
          <Link key={item.href} href={item.href} className={`module-card module-card--${item.motion}`}>
            <LinkMotionBadge type={item.motion} size="large" />

            <span className="module-card__index">{String(index + 1).padStart(2, '0')}</span>
            <h2>{item.label}</h2>
            <p>{item.text}</p>

            <span className="module-action-strip">
              <span>Open Module</span>
              <strong>→</strong>
            </span>
          </Link>
        ))}
      </section>

      <section className="dash-board-grid">
        <article className="dash-panel">
          <div className="dash-panel-head">
            <p className="dash-eyebrow">Cost Risk</p>
            <h2>Low Margin Recipes</h2>
          </div>

          <div className="dash-list">
            {lowMarginRecipes.map((item) => (
              <div key={item.recipe.id}>
                <strong>{item.recipe.name}</strong>
                <span>{percent(item.margin)}</span>
              </div>
            ))}

            {lowMarginRecipes.length === 0 && <p className="dash-empty">No low margin recipes found.</p>}
          </div>
        </article>

        <article className="dash-panel">
          <div className="dash-panel-head">
            <p className="dash-eyebrow">Recipe Cost</p>
            <h2>Most Expensive</h2>
          </div>

          <div className="dash-list">
            {mostExpensiveRecipes.map((recipe) => (
              <div key={recipe.id}>
                <strong>{recipe.name}</strong>
                <span>{money(recipeTotalCost(recipe))}</span>
              </div>
            ))}

            {mostExpensiveRecipes.length === 0 && <p className="dash-empty">No recipes available.</p>}
          </div>
        </article>

        <article className="dash-panel dash-panel--wide">
          <div className="dash-panel-head">
            <p className="dash-eyebrow">Recent</p>
            <h2>Recent Recipes</h2>
          </div>

          <div className="dash-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Recipe</th>
                  <th>Course</th>
                  <th>Status</th>
                  <th>Ingredients</th>
                  <th>Total Cost</th>
                  <th>Cost / Portion</th>
                </tr>
              </thead>
              <tbody>
                {recentRecipes.map((recipe) => (
                  <tr key={recipe.id}>
                    <td>
                      <strong>{recipe.name}</strong>
                      <span>{recipe.code}</span>
                    </td>
                    <td>{recipe.courseCategory || '—'}</td>
                    <td>{recipe.status}</td>
                    <td>{recipe.ingredients.length}</td>
                    <td>{money(recipeTotalCost(recipe))}</td>
                    <td>{money(recipePortionCost(recipe))}</td>
                  </tr>
                ))}

                {recentRecipes.length === 0 && (
                  <tr>
                    <td colSpan={6} className="dash-empty-cell">
                      No recent recipes found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <style jsx>{`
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
            radial-gradient(circle at 14% 12%, rgba(240, 185, 74, 0.18), transparent 34%),
            radial-gradient(circle at 84% 24%, rgba(255, 200, 90, 0.14), transparent 30%),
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
          border: 1px solid rgba(214, 161, 58, 0.24);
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

        .dash-motion-link,
        .module-card {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          transform-origin: center;
        }

        .dash-motion-link {
          gap: 12px;
          animation: visibleButtonMove 0.55s ease-in-out infinite;
          transition:
            transform 120ms ease,
            box-shadow 120ms ease,
            filter 120ms ease,
            border-color 120ms ease;
        }

        .dash-motion-link::before,
        .module-card::before {
          content: '';
          position: absolute;
          inset: -80% auto -80% -90%;
          width: 72%;
          z-index: 1;
          background: linear-gradient(
            115deg,
            transparent,
            rgba(255, 255, 255, 0.72),
            transparent
          );
          transform: rotate(12deg);
          animation: visibleSweep 1s ease-in-out infinite;
          pointer-events: none;
        }

        .dash-motion-link:hover {
          transform: translateY(-8px) scale(1.06);
          filter: saturate(1.18);
          border-color: rgba(214, 161, 58, 0.58);
          box-shadow:
            0 28px 72px rgba(11, 15, 16, 0.18),
            0 12px 36px rgba(214, 161, 58, 0.34);
          animation-duration: 0.28s;
        }

        .dash-motion-link:active,
        .module-card:active {
          transform: scale(0.92);
        }

        .dash-motion-label {
          position: relative;
          z-index: 3;
          white-space: nowrap;
        }

        .link-motion-badge {
          position: relative;
          z-index: 3;
          display: grid;
          place-items: center;
          flex: 0 0 auto;
          border-radius: 999px;
          background:
            radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.9), transparent 46%),
            linear-gradient(135deg, rgba(240, 185, 74, 0.95), rgba(214, 161, 58, 0.88));
          border: 1px solid rgba(155, 106, 32, 0.26);
          box-shadow:
            0 16px 36px rgba(155, 106, 32, 0.24),
            inset 0 1px 0 rgba(255, 255, 255, 0.8);
          overflow: visible;
        }

        .link-motion-badge--small {
          width: 44px;
          height: 44px;
        }

        .link-motion-badge--large {
          width: 92px;
          height: 92px;
          position: absolute;
          top: 16px;
          right: 16px;
        }

        .link-motion-badge__orbit {
          position: absolute;
          inset: -7px;
          border-radius: inherit;
          border: 1px dashed rgba(155, 106, 32, 0.5);
          animation: orbitSpin 0.9s linear infinite;
        }

        .link-motion-badge__trail {
          position: absolute;
          width: 20px;
          height: 4px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.8);
          box-shadow: 0 0 16px rgba(255, 200, 90, 0.8);
          animation: trailMove 0.36s ease-in-out infinite;
        }

        .link-motion-badge__trail--one {
          left: -18px;
          top: 38%;
        }

        .link-motion-badge__trail--two {
          left: -12px;
          top: 58%;
          animation-delay: -0.18s;
        }

        .motion-gear {
          position: relative;
          width: 100%;
          height: 100%;
          display: grid;
          place-items: center;
        }

        .motion-gear__main {
          font-size: 28px;
          line-height: 1;
          animation: gearSpin 0.34s linear infinite;
        }

        .link-motion-badge--large .motion-gear__main {
          font-size: 58px;
        }

        .motion-gear__small {
          position: absolute;
          right: 5px;
          bottom: 6px;
          font-size: 16px;
          line-height: 1;
          animation: gearSpinReverse 0.24s linear infinite;
        }

        .link-motion-badge--large .motion-gear__small {
          right: 8px;
          bottom: 10px;
          font-size: 30px;
        }

        .motion-runner {
          position: relative;
          width: 34px;
          height: 34px;
          animation: runnerWhole 0.22s ease-in-out infinite;
        }

        .link-motion-badge--large .motion-runner {
          width: 62px;
          height: 62px;
        }

        .motion-runner__hat {
          position: absolute;
          left: 11px;
          top: 1px;
          width: 13px;
          height: 8px;
          border-radius: 999px 999px 4px 4px;
          background: white;
          box-shadow:
            -5px 4px 0 white,
            5px 4px 0 white;
        }

        .link-motion-badge--large .motion-runner__hat {
          left: 20px;
          width: 22px;
          height: 14px;
          box-shadow:
            -9px 7px 0 white,
            9px 7px 0 white;
        }

        .motion-runner__head {
          position: absolute;
          left: 12px;
          top: 10px;
          width: 11px;
          height: 11px;
          border-radius: 999px;
          background: #d8a169;
        }

        .link-motion-badge--large .motion-runner__head {
          left: 23px;
          top: 20px;
          width: 19px;
          height: 19px;
        }

        .motion-runner__body {
          position: absolute;
          left: 11px;
          top: 21px;
          width: 13px;
          height: 10px;
          border-radius: 6px;
          background: #171d1f;
        }

        .link-motion-badge--large .motion-runner__body {
          left: 22px;
          top: 39px;
          width: 22px;
          height: 18px;
          border-radius: 10px;
        }

        .motion-runner__arm,
        .motion-runner__leg {
          position: absolute;
          height: 3px;
          width: 14px;
          border-radius: 999px;
          background: #171d1f;
          transform-origin: 2px 1px;
        }

        .link-motion-badge--large .motion-runner__arm,
        .link-motion-badge--large .motion-runner__leg {
          height: 5px;
          width: 24px;
        }

        .motion-runner__arm--one {
          left: 23px;
          top: 22px;
          animation: limbOne 0.16s ease-in-out infinite;
        }

        .motion-runner__arm--two {
          left: 2px;
          top: 22px;
          animation: limbTwo 0.16s ease-in-out infinite;
        }

        .motion-runner__leg--one {
          left: 22px;
          top: 32px;
          animation: limbTwo 0.16s ease-in-out infinite;
        }

        .motion-runner__leg--two {
          left: 3px;
          top: 32px;
          animation: limbOne 0.16s ease-in-out infinite;
        }

        .link-motion-badge--large .motion-runner__arm--one {
          left: 42px;
          top: 42px;
        }

        .link-motion-badge--large .motion-runner__arm--two {
          left: 5px;
          top: 42px;
        }

        .link-motion-badge--large .motion-runner__leg--one {
          left: 41px;
          top: 60px;
        }

        .link-motion-badge--large .motion-runner__leg--two {
          left: 5px;
          top: 60px;
        }

        .motion-chef {
          position: relative;
          width: 36px;
          height: 36px;
          animation: chefWhole 0.28s ease-in-out infinite;
        }

        .link-motion-badge--large .motion-chef {
          width: 66px;
          height: 66px;
        }

        .motion-chef__hat {
          position: absolute;
          left: 9px;
          top: 0;
          width: 18px;
          height: 11px;
          border-radius: 999px 999px 4px 4px;
          background: white;
          box-shadow:
            -5px 4px 0 white,
            6px 4px 0 white;
        }

        .link-motion-badge--large .motion-chef__hat {
          left: 16px;
          width: 32px;
          height: 18px;
          box-shadow:
            -10px 7px 0 white,
            10px 7px 0 white;
        }

        .motion-chef__face {
          position: absolute;
          left: 12px;
          top: 12px;
          width: 13px;
          height: 13px;
          border-radius: 999px;
          background: #d8a169;
        }

        .link-motion-badge--large .motion-chef__face {
          left: 22px;
          top: 23px;
          width: 22px;
          height: 22px;
        }

        .motion-chef__book {
          position: absolute;
          left: 7px;
          bottom: 1px;
          width: 24px;
          height: 13px;
          border-radius: 4px;
          background: rgba(255, 255, 255, 0.95);
          border: 1px solid rgba(155, 106, 32, 0.28);
          perspective: 80px;
        }

        .link-motion-badge--large .motion-chef__book {
          left: 10px;
          width: 46px;
          height: 24px;
        }

        .motion-chef__book-page {
          position: absolute;
          inset: 1px 2px;
          border-radius: 3px;
          background: rgba(255, 255, 255, 0.9);
          transform-origin: left center;
        }

        .motion-chef__book-page--one {
          animation: bookFlip 0.42s ease-in-out infinite;
        }

        .motion-chef__book-page--two {
          inset: 3px 4px;
          opacity: 0.7;
          animation: bookFlip 0.42s ease-in-out infinite reverse;
        }

        .motion-costing {
          position: relative;
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.85);
          border: 1px solid rgba(155, 106, 32, 0.26);
          animation: costingTap 0.3s ease-in-out infinite;
        }

        .link-motion-badge--large .motion-costing {
          width: 66px;
          height: 66px;
          border-radius: 16px;
        }

        .motion-costing__currency {
          position: absolute;
          left: 50%;
          top: -4px;
          transform: translateX(-50%);
          color: #171d1f;
          font-size: 21px;
          font-weight: 950;
        }

        .link-motion-badge--large .motion-costing__currency {
          top: -7px;
          font-size: 38px;
        }

        .motion-costing__screen {
          position: absolute;
          left: 7px;
          right: 7px;
          top: 16px;
          height: 6px;
          border-radius: 3px;
          background: rgba(23, 29, 31, 0.75);
          animation: screenGlow 0.3s ease-in-out infinite;
        }

        .link-motion-badge--large .motion-costing__screen {
          left: 11px;
          right: 11px;
          top: 28px;
          height: 10px;
        }

        .motion-costing__keys {
          position: absolute;
          left: 8px;
          right: 8px;
          bottom: 5px;
          height: 10px;
          background:
            radial-gradient(circle, #9b6a20 0 2px, transparent 2.5px) 0 0 / 9px 8px;
        }

        .link-motion-badge--large .motion-costing__keys {
          left: 13px;
          right: 13px;
          bottom: 9px;
          height: 18px;
          background:
            radial-gradient(circle, #9b6a20 0 3px, transparent 3.5px) 0 0 / 15px 14px;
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
            transform 160ms ease;
        }

        .dash-search-panel input:focus {
          border-color: rgba(214, 161, 58, 0.58);
          box-shadow: 0 0 0 4px rgba(214, 161, 58, 0.12);
          transform: translateY(-1px);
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
          min-height: 255px;
          padding: 22px;
          padding-right: 118px;
          border-radius: 26px;
          text-decoration: none;
          color: inherit;
          animation: visibleCardMove 0.7s ease-in-out infinite;
          transition:
            transform 120ms ease,
            box-shadow 120ms ease,
            border-color 120ms ease,
            filter 120ms ease;
        }

        .module-card:hover {
          transform: translateY(-10px) scale(1.045);
          border-color: rgba(214, 161, 58, 0.5);
          box-shadow:
            0 36px 92px rgba(11, 15, 16, 0.18),
            0 12px 34px rgba(214, 161, 58, 0.26);
          filter: saturate(1.16);
          animation-duration: 0.28s;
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

        .module-action-strip {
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
          background: rgba(255, 255, 255, 0.72);
          border: 1px solid rgba(214, 161, 58, 0.22);
          box-shadow: 0 10px 24px rgba(214, 161, 58, 0.16);
          font-size: 12px;
          font-weight: 950;
          animation: actionStripMove 0.35s ease-in-out infinite;
        }

        .module-action-strip strong {
          font-size: 20px;
          line-height: 1;
        }

        .dash-board-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        .dash-panel {
          padding: clamp(18px, 3vw, 30px);
          border-radius: 34px;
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

        @keyframes visibleButtonMove {
          0%,
          100% {
            transform: translateY(0) scale(1);
          }
          50% {
            transform: translateY(-5px) scale(1.04);
          }
        }

        @keyframes visibleCardMove {
          0%,
          100% {
            transform: translateY(0) scale(1);
          }
          50% {
            transform: translateY(-8px) scale(1.018);
          }
        }

        @keyframes visibleSweep {
          0% {
            transform: translateX(0) rotate(12deg);
            opacity: 0;
          }
          18% {
            opacity: 0.78;
          }
          100% {
            transform: translateX(470%) rotate(12deg);
            opacity: 0;
          }
        }

        @keyframes orbitSpin {
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes trailMove {
          0%,
          100% {
            transform: translateX(0);
            opacity: 0.25;
          }
          50% {
            transform: translateX(-8px);
            opacity: 1;
          }
        }

        @keyframes gearSpin {
          to {
            transform: rotate(360deg) scale(1.1);
          }
        }

        @keyframes gearSpinReverse {
          to {
            transform: rotate(-360deg) scale(1.08);
          }
        }

        @keyframes runnerWhole {
          0%,
          100% {
            transform: translateX(0) translateY(0) scale(1);
          }
          50% {
            transform: translateX(9px) translateY(-5px) scale(1.15);
          }
        }

        @keyframes limbOne {
          0%,
          100% {
            transform: rotate(52deg);
          }
          50% {
            transform: rotate(-54deg);
          }
        }

        @keyframes limbTwo {
          0%,
          100% {
            transform: rotate(-54deg);
          }
          50% {
            transform: rotate(52deg);
          }
        }

        @keyframes chefWhole {
          0%,
          100% {
            transform: translateY(0) rotate(0deg) scale(1);
          }
          50% {
            transform: translateY(-7px) rotate(-7deg) scale(1.15);
          }
        }

        @keyframes bookFlip {
          0%,
          100% {
            transform: rotateY(0deg);
          }
          50% {
            transform: rotateY(-70deg);
          }
        }

        @keyframes costingTap {
          0%,
          100% {
            transform: translateY(0) rotate(0deg) scale(1);
          }
          50% {
            transform: translateY(-7px) rotate(-7deg) scale(1.15);
          }
        }

        @keyframes screenGlow {
          0%,
          100% {
            opacity: 0.72;
          }
          50% {
            opacity: 1;
            box-shadow: 0 0 18px rgba(255, 200, 90, 0.95);
          }
        }

        @keyframes actionStripMove {
          0%,
          100% {
            transform: translateX(0);
          }
          50% {
            transform: translateX(8px);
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

          .link-motion-badge--large {
            width: 76px;
            height: 76px;
          }
        }
      `}</style>
    </main>
  );
}