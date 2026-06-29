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
    },
    {
      label: 'Recipe Cards',
      href: '/myrecipebook/recipes',
      text: 'Recipe information, linked ingredients, and costing base.',
    },
    {
      label: 'Recipe Costing',
      href: '/myrecipebook/recipe-costing',
      text: 'Markup, selling price, food cost percentage, and profit.',
    },
    {
      label: 'Main Recipe Book',
      href: '/myrecipebook',
      text: 'Categories, recipe groups, and protected sections.',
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
          <Link href="/myrecipebook" className="dash-link">
            Back
          </Link>
          <Link href="/myrecipebook/raw-materials" className="dash-primary">
            Add Raw Material
          </Link>
          <Link href="/myrecipebook/recipes" className="dash-primary">
            Add Recipe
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
          <Link key={item.href} href={item.href} className="module-card">
            <span>{String(index + 1).padStart(2, '0')}</span>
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
          min-height: 220px;
          padding: 20px;
          border-radius: 26px;
          text-decoration: none;
          transition:
            transform 220ms ease,
            box-shadow 220ms ease,
            border-color 220ms ease;
        }

        .module-card:hover {
          transform: translateY(-4px);
          border-color: rgba(214, 161, 58, 0.34);
          box-shadow: 0 32px 82px rgba(11, 15, 16, 0.14);
        }

        .module-card span {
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