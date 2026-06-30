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

  const moduleLinks = [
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
      motion: 'book',
    },
    {
      label: 'Recipe Costing',
      href: '/myrecipebook/recipe-costing',
      text: 'Markup, selling price, food cost percentage, and profit.',
      motion: 'calculator',
    },
    {
      label: 'Main Recipe Book',
      href: '/myrecipebook',
      text: 'Categories, recipe groups, and protected sections.',
      motion: 'chef',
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
          <Link href="/myrecipebook" className="dash-link action-button action-button--back">
            <span className="chef-runner-mini" aria-hidden="true">
              <span className="chef-runner-mini__hat" />
              <span className="chef-runner-mini__head" />
              <span className="chef-runner-mini__body" />
              <span className="chef-runner-mini__arm chef-runner-mini__arm--one" />
              <span className="chef-runner-mini__arm chef-runner-mini__arm--two" />
              <span className="chef-runner-mini__leg chef-runner-mini__leg--one" />
              <span className="chef-runner-mini__leg chef-runner-mini__leg--two" />
            </span>
            <span className="action-button__label">Back</span>
          </Link>

          <Link href="/myrecipebook/raw-materials" className="dash-primary action-button action-button--gear">
            <span className="action-gear" aria-hidden="true">⚙</span>
            <span className="action-button__label">Add Raw Material</span>
          </Link>

          <Link href="/myrecipebook/recipes" className="dash-primary action-button action-button--chef">
            <span className="action-chef-book" aria-hidden="true">
              <span className="action-chef-book__hat" />
              <span className="action-chef-book__page" />
            </span>
            <span className="action-button__label">Add Recipe</span>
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
            <div className={`module-motion module-motion--${item.motion}`} aria-hidden="true">
              {item.motion === 'gear' && (
                <>
                  <span className="module-gear module-gear--large">⚙</span>
                  <span className="module-gear module-gear--small">⚙</span>
                </>
              )}

              {item.motion === 'book' && (
                <span className="module-book">
                  <span className="module-book__cover" />
                  <span className="module-book__page module-book__page--one" />
                  <span className="module-book__page module-book__page--two" />
                </span>
              )}

              {item.motion === 'calculator' && (
                <span className="module-calculator">
                  <span className="module-calculator__screen" />
                  <span className="module-calculator__keys" />
                </span>
              )}

              {item.motion === 'chef' && (
                <span className="module-chef">
                  <span className="module-chef__hat" />
                  <span className="module-chef__head" />
                  <span className="module-chef__body" />
                  <span className="module-chef__leg module-chef__leg--one" />
                  <span className="module-chef__leg module-chef__leg--two" />
                </span>
              )}
            </div>

            <span className="module-card__index">{String(index + 1).padStart(2, '0')}</span>
            <h2>{item.label}</h2>
            <p>{item.text}</p>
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
          gap: 10px;
          flex-wrap: wrap;
          justify-content: flex-end;
        }

        .dash-link,
        .dash-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 42px;
          padding: 0 16px;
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

        .action-button {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          gap: 8px;
          transform: translate3d(0, 0, 0);
          transition:
            transform 180ms ease,
            box-shadow 180ms ease,
            border-color 180ms ease,
            filter 180ms ease;
        }

        .action-button::before {
          content: '';
          position: absolute;
          inset: -70% auto -70% -76%;
          z-index: 1;
          width: 56%;
          background: linear-gradient(
            115deg,
            transparent,
            rgba(255, 255, 255, 0.54),
            transparent
          );
          transform: rotate(12deg);
          opacity: 0.45;
          pointer-events: none;
          animation: actionSweepIdle 4.2s ease-in-out infinite;
        }

        .action-button:hover {
          transform: translateY(-3px);
          border-color: rgba(214, 161, 58, 0.45);
          filter: saturate(1.08);
        }

        .action-button:hover::before {
          opacity: 1;
          animation: actionSweep 760ms ease forwards;
        }

        .action-button:active {
          transform: scale(0.955);
        }

        .action-button__label {
          position: relative;
          z-index: 2;
          white-space: nowrap;
        }

        .action-button--back {
          box-shadow:
            0 10px 24px rgba(11, 15, 16, 0.08),
            inset 0 0 0 1px rgba(214, 161, 58, 0.1);
        }

        .action-button--back:hover {
          box-shadow:
            0 16px 36px rgba(11, 15, 16, 0.12),
            inset 0 0 0 1px rgba(214, 161, 58, 0.18);
        }

        .action-button--gear,
        .action-button--chef {
          box-shadow:
            0 14px 34px rgba(214, 161, 58, 0.22),
            0 4px 14px rgba(11, 15, 16, 0.08);
        }

        .action-button--gear:hover,
        .action-button--chef:hover {
          box-shadow:
            0 18px 42px rgba(214, 161, 58, 0.34),
            0 6px 18px rgba(11, 15, 16, 0.12);
        }

        .chef-runner-mini {
          position: relative;
          z-index: 2;
          width: 28px;
          height: 25px;
          flex: 0 0 28px;
          transform: scaleX(-1);
          animation: chefRunBack 820ms ease-in-out infinite;
        }

        .chef-runner-mini__hat {
          position: absolute;
          left: 8px;
          top: 0;
          width: 11px;
          height: 7px;
          border-radius: 999px 999px 4px 4px;
          background: #ffffff;
          box-shadow:
            -4px 3px 0 #ffffff,
            4px 3px 0 #ffffff;
        }

        .chef-runner-mini__head {
          position: absolute;
          left: 9px;
          top: 8px;
          width: 9px;
          height: 9px;
          border-radius: 999px;
          background: #d8a169;
        }

        .chef-runner-mini__body {
          position: absolute;
          left: 10px;
          top: 16px;
          width: 10px;
          height: 8px;
          border-radius: 5px;
          background: #171d1f;
        }

        .chef-runner-mini__arm,
        .chef-runner-mini__leg {
          position: absolute;
          height: 3px;
          width: 11px;
          border-radius: 999px;
          background: #171d1f;
          transform-origin: 2px 1px;
        }

        .chef-runner-mini__arm--one {
          left: 18px;
          top: 17px;
          animation: chefLimbOne 360ms ease-in-out infinite;
        }

        .chef-runner-mini__arm--two {
          left: 3px;
          top: 17px;
          animation: chefLimbTwo 360ms ease-in-out infinite;
        }

        .chef-runner-mini__leg--one {
          left: 18px;
          top: 23px;
          animation: chefLimbTwo 360ms ease-in-out infinite;
        }

        .chef-runner-mini__leg--two {
          left: 4px;
          top: 23px;
          animation: chefLimbOne 360ms ease-in-out infinite;
        }

        .action-button--back:hover .chef-runner-mini {
          animation-duration: 520ms;
        }

        .action-button--back:hover .chef-runner-mini__arm--one,
        .action-button--back:hover .chef-runner-mini__leg--two,
        .action-button--back:hover .chef-runner-mini__arm--two,
        .action-button--back:hover .chef-runner-mini__leg--one {
          animation-duration: 260ms;
        }

        .action-gear {
          position: relative;
          z-index: 2;
          display: inline-grid;
          place-items: center;
          width: 20px;
          height: 20px;
          font-size: 16px;
          line-height: 1;
          transform-origin: center;
          animation: gearRotate 3s linear infinite;
        }

        .action-button--gear:hover .action-gear {
          animation-duration: 900ms;
        }

        .action-chef-book {
          position: relative;
          z-index: 2;
          width: 24px;
          height: 22px;
          flex: 0 0 24px;
          animation: chefBookBounce 1.7s ease-in-out infinite;
        }

        .action-chef-book__hat {
          position: absolute;
          left: 4px;
          top: 0;
          width: 15px;
          height: 10px;
          border-radius: 999px 999px 4px 4px;
          background: #ffffff;
          box-shadow:
            -4px 4px 0 #ffffff,
            5px 4px 0 #ffffff;
        }

        .action-chef-book__page {
          position: absolute;
          left: 3px;
          bottom: 0;
          width: 19px;
          height: 12px;
          border-radius: 4px;
          background: rgba(255, 255, 255, 0.9);
          border: 1px solid rgba(155, 106, 32, 0.26);
        }

        .action-chef-book__page::after {
          content: '';
          position: absolute;
          left: 50%;
          top: 2px;
          bottom: 2px;
          width: 1px;
          background: rgba(155, 106, 32, 0.24);
        }

        .action-button--chef:hover .action-chef-book {
          animation-duration: 680ms;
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
            border-color 180ms ease,
            box-shadow 180ms ease,
            transform 180ms ease;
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
          transition:
            transform 220ms ease,
            box-shadow 220ms ease,
            border-color 220ms ease;
          animation: kpiFloat 5.8s ease-in-out infinite;
        }

        .dash-kpis article:nth-child(2n) {
          animation-delay: -1.2s;
        }

        .dash-kpis article:nth-child(3n) {
          animation-delay: -2.4s;
        }

        .dash-kpis article:hover {
          transform: translateY(-4px);
          border-color: rgba(214, 161, 58, 0.3);
          box-shadow: 0 30px 78px rgba(11, 15, 16, 0.13);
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
          min-height: 220px;
          position: relative;
          padding: 20px;
          border-radius: 26px;
          text-decoration: none;
          overflow: hidden;
          transition:
            transform 220ms ease,
            box-shadow 220ms ease,
            border-color 220ms ease,
            filter 220ms ease;
        }

        .module-card::before {
          content: '';
          position: absolute;
          inset: -40%;
          background:
            radial-gradient(circle at 18% 12%, rgba(240, 185, 74, 0.16), transparent 28%),
            conic-gradient(
              from 180deg,
              transparent,
              rgba(214, 161, 58, 0.08),
              rgba(255, 200, 90, 0.14),
              transparent
            );
          opacity: 0.38;
          transform: rotate(0deg) scale(0.92);
          transition: opacity 220ms ease;
          pointer-events: none;
          animation: moduleGlowSpin 14s linear infinite;
        }

        .module-card::after {
          content: '';
          position: absolute;
          left: -80%;
          top: -40%;
          width: 50%;
          height: 180%;
          background: linear-gradient(
            115deg,
            transparent,
            rgba(255, 255, 255, 0.44),
            transparent
          );
          transform: rotate(12deg);
          opacity: 0.42;
          pointer-events: none;
          animation: moduleSweepIdle 5.4s ease-in-out infinite;
        }

        .module-card:hover {
          transform: translateY(-7px) scale(1.012);
          border-color: rgba(214, 161, 58, 0.38);
          box-shadow: 0 36px 92px rgba(11, 15, 16, 0.16);
          filter: saturate(1.04);
        }

        .module-card:hover::before {
          opacity: 1;
          animation-duration: 4.8s;
        }

        .module-card:hover::after {
          opacity: 1;
          animation: moduleSweep 900ms ease forwards;
        }

        .module-card__index {
          position: relative;
          z-index: 2;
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

        .module-card h2,
        .module-card p {
          position: relative;
          z-index: 2;
        }

        .module-card h2 {
          font-size: clamp(23px, 2.5vw, 36px);
          line-height: 0.98;
        }

        .module-card p {
          margin: 12px 0 0;
          color: rgba(23, 29, 31, 0.68);
          font-size: 13.5px;
          line-height: 1.6;
          font-weight: 650;
        }

        .module-motion {
          position: absolute;
          right: 18px;
          top: 18px;
          z-index: 1;
          width: 72px;
          height: 72px;
          display: grid;
          place-items: center;
          opacity: 0.82;
          transform: translate3d(0, 0, 0);
          pointer-events: none;
          transition:
            opacity 220ms ease,
            transform 220ms ease;
        }

        .module-card:hover .module-motion {
          opacity: 1;
          transform: translateY(-3px) scale(1.04);
        }

        .module-gear {
          position: absolute;
          color: #9b6a20;
          line-height: 1;
          filter: drop-shadow(0 10px 18px rgba(214, 161, 58, 0.2));
        }

        .module-gear--large {
          font-size: 50px;
          animation: gearRotate 4.4s linear infinite;
        }

        .module-gear--small {
          right: 4px;
          bottom: 8px;
          font-size: 27px;
          animation: gearRotateReverse 3s linear infinite;
        }

        .module-card:hover .module-gear--large {
          animation-duration: 1.8s;
        }

        .module-card:hover .module-gear--small {
          animation-duration: 1.25s;
        }

        .module-book {
          position: relative;
          width: 58px;
          height: 48px;
          perspective: 140px;
        }

        .module-book__cover,
        .module-book__page {
          position: absolute;
          inset: 0;
          border-radius: 8px 14px 14px 8px;
          border: 1px solid rgba(155, 106, 32, 0.3);
          background: linear-gradient(135deg, #f0b94a, #d6a13a);
          transform-origin: left center;
          box-shadow: 0 16px 30px rgba(155, 106, 32, 0.18);
        }

        .module-book__cover {
          animation: bookCoverFlip 3.8s ease-in-out infinite;
        }

        .module-book__page {
          inset: 5px 4px 5px 8px;
          background: rgba(255, 255, 255, 0.88);
        }

        .module-book__page--one {
          animation: bookPageFlip 3.8s ease-in-out infinite;
        }

        .module-book__page--two {
          inset: 9px 7px 8px 12px;
          background: rgba(255, 255, 255, 0.7);
        }

        .module-card:hover .module-book__cover {
          animation-duration: 1.4s;
        }

        .module-card:hover .module-book__page--one {
          animation-duration: 1.4s;
        }

        .module-calculator {
          position: relative;
          width: 54px;
          height: 62px;
          border-radius: 14px;
          border: 1px solid rgba(155, 106, 32, 0.28);
          background: linear-gradient(145deg, rgba(255, 255, 255, 0.88), rgba(240, 185, 74, 0.38));
          box-shadow: 0 16px 30px rgba(155, 106, 32, 0.16);
          animation: calculatorTap 2.6s ease-in-out infinite;
        }

        .module-calculator__screen {
          position: absolute;
          left: 9px;
          right: 9px;
          top: 9px;
          height: 13px;
          border-radius: 5px;
          background: rgba(23, 29, 31, 0.72);
          animation: calculatorScreen 2.6s ease-in-out infinite;
        }

        .module-calculator__keys {
          position: absolute;
          left: 10px;
          right: 10px;
          top: 31px;
          height: 22px;
          background:
            radial-gradient(circle, #9b6a20 0 2px, transparent 2.5px) 0 0 / 12px 11px;
        }

        .module-card:hover .module-calculator,
        .module-card:hover .module-calculator__screen {
          animation-duration: 1.1s;
        }

        .module-chef {
          position: relative;
          width: 58px;
          height: 58px;
          transform-origin: center;
          animation: moduleChefRun 760ms ease-in-out infinite;
        }

        .module-chef__hat {
          position: absolute;
          left: 17px;
          top: 0;
          width: 24px;
          height: 16px;
          border-radius: 999px 999px 7px 7px;
          background: #fff;
          box-shadow:
            -9px 6px 0 #fff,
            9px 6px 0 #fff;
        }

        .module-chef__head {
          position: absolute;
          left: 18px;
          top: 18px;
          width: 22px;
          height: 22px;
          border-radius: 999px;
          background: #d8a169;
        }

        .module-chef__body {
          position: absolute;
          left: 15px;
          top: 38px;
          width: 28px;
          height: 18px;
          border-radius: 12px 12px 8px 8px;
          background: #171d1f;
        }

        .module-chef__leg {
          position: absolute;
          top: 54px;
          width: 20px;
          height: 4px;
          border-radius: 999px;
          background: #171d1f;
          transform-origin: 2px 2px;
        }

        .module-chef__leg--one {
          left: 31px;
          animation: chefLimbOne 360ms ease-in-out infinite;
        }

        .module-chef__leg--two {
          left: 9px;
          animation: chefLimbTwo 360ms ease-in-out infinite;
        }

        .module-card:hover .module-chef {
          animation-duration: 420ms;
        }

        .module-card:hover .module-chef__leg--one,
        .module-card:hover .module-chef__leg--two {
          animation-duration: 260ms;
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

        @keyframes actionSweepIdle {
          0%,
          62% {
            transform: translateX(0) rotate(12deg);
            opacity: 0;
          }
          74% {
            opacity: 0.42;
          }
          100% {
            transform: translateX(440%) rotate(12deg);
            opacity: 0;
          }
        }

        @keyframes actionSweep {
          from {
            transform: translateX(0) rotate(12deg);
          }
          to {
            transform: translateX(440%) rotate(12deg);
          }
        }

        @keyframes chefRunBack {
          0%,
          100% {
            transform: scaleX(-1) translateX(0) translateY(0);
          }
          50% {
            transform: scaleX(-1) translateX(-5px) translateY(-2px);
          }
        }

        @keyframes chefLimbOne {
          0%,
          100% {
            transform: rotate(36deg);
          }
          50% {
            transform: rotate(-38deg);
          }
        }

        @keyframes chefLimbTwo {
          0%,
          100% {
            transform: rotate(-38deg);
          }
          50% {
            transform: rotate(36deg);
          }
        }

        @keyframes gearRotate {
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes gearRotateReverse {
          to {
            transform: rotate(-360deg);
          }
        }

        @keyframes chefBookBounce {
          0%,
          100% {
            transform: translateY(0) rotate(0deg);
          }
          50% {
            transform: translateY(-3px) rotate(-2deg);
          }
        }

        @keyframes kpiFloat {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-3px);
          }
        }

        @keyframes moduleGlowSpin {
          to {
            transform: rotate(360deg) scale(1.02);
          }
        }

        @keyframes moduleSweepIdle {
          0%,
          68% {
            transform: translateX(0) rotate(12deg);
            opacity: 0;
          }
          80% {
            opacity: 0.36;
          }
          100% {
            transform: translateX(420%) rotate(12deg);
            opacity: 0;
          }
        }

        @keyframes moduleSweep {
          from {
            transform: translateX(0) rotate(12deg);
          }
          to {
            transform: translateX(420%) rotate(12deg);
          }
        }

        @keyframes bookCoverFlip {
          0%,
          100% {
            transform: rotateY(0deg);
          }
          50% {
            transform: rotateY(-42deg);
          }
        }

        @keyframes bookPageFlip {
          0%,
          100% {
            transform: rotateY(0deg);
          }
          50% {
            transform: rotateY(-24deg);
          }
        }

        @keyframes calculatorTap {
          0%,
          100% {
            transform: translateY(0) rotate(0deg);
          }
          35% {
            transform: translateY(-3px) rotate(-2deg);
          }
          70% {
            transform: translateY(1px) rotate(1deg);
          }
        }

        @keyframes calculatorScreen {
          0%,
          100% {
            opacity: 0.72;
          }
          50% {
            opacity: 1;
            box-shadow: 0 0 16px rgba(255, 200, 90, 0.72);
          }
        }

        @keyframes moduleChefRun {
          0%,
          100% {
            transform: translateX(0) translateY(0);
          }
          50% {
            transform: translateX(4px) translateY(-3px);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .action-button,
          .action-button::before,
          .chef-runner-mini,
          .chef-runner-mini__arm,
          .chef-runner-mini__leg,
          .action-gear,
          .action-chef-book,
          .dash-search-panel input,
          .dash-kpis article,
          .module-card,
          .module-card::before,
          .module-card::after,
          .module-motion,
          .module-gear,
          .module-book__cover,
          .module-book__page,
          .module-calculator,
          .module-calculator__screen,
          .module-chef,
          .module-chef__leg {
            animation: none !important;
            transition: none !important;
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
        }
      `}</style>
    </main>
  );
}