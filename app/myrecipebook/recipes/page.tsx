'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChangeEvent, useEffect, useMemo, useState } from 'react';

type BaseUom = 'gm' | 'ml' | 'pc';

type RawMaterial = {
  id: string;
  code: string;
  name: string;
  category: string;
  brand: string;
  supplier: string;
  supplierContact: string;
  sku: string;
  purchaseUom: string;
  purchaseQty: number;
  purchasePrice: number;
  conversionQty: number;
  baseUom: BaseUom;
  unitCost: number;
  status: 'Active' | 'Inactive';
  notes: string;
  updatedAt: number;
};

type RecipeIngredient = {
  id: string;
  rawMaterialId: string;
  code: string;
  name: string;
  category: string;
  supplier: string;
  baseUom: BaseUom;
  unitCost: number;
  qtyUsed: number;
  wastePercent: number;
  lineCost: number;
};

type Recipe = {
  id: string;
  code: string;
  name: string;
  imageDataUrl?: string;
  courseCategory: string;
  chefNote: string;
  prepTime: string;
  cookTime: string;
  batchYield: string;
  portionYield: number;
  servingSize: string;
  cuisine: string;
  shelfLife: string;
  calories: string;
  allergens: string;
  plateGlass: string;
  createdDate: string;
  createdBy: string;
  level: string;
  equipmentNeeded: string;
  status: 'Draft' | 'Active' | 'Archived';
  ingredients: RecipeIngredient[];
  preparation: string;
  cookingProcedure: string;
  plating: string;
  serviceNotes: string;
  updatedAt: number;
};

const RAW_STORAGE_KEY = 'myrecipebook:raw-materials:v1';
const RECIPE_STORAGE_KEY = 'myrecipebook:recipes:v1';

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function createRecipeCode() {
  return `RC-${Date.now().toString().slice(-6)}`;
}

function escapeHtml(input: string) {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function effectiveQty(qtyUsed: number, wastePercent: number) {
  const qty = Number(qtyUsed) || 0;
  const waste = Number(wastePercent) || 0;
  return qty + qty * (waste / 100);
}

function syncIngredientCost(ingredient: RecipeIngredient, materials: RawMaterial[]): RecipeIngredient {
  const material = materials.find((item) => item.id === ingredient.rawMaterialId);
  const qtyUsed = Number(ingredient.qtyUsed) || 0;
  const wastePercent = Number(ingredient.wastePercent) || 0;

  if (!material) {
    const unitCost = Number(ingredient.unitCost) || 0;

    return {
      ...ingredient,
      qtyUsed,
      wastePercent,
      unitCost,
      lineCost: effectiveQty(qtyUsed, wastePercent) * unitCost,
    };
  }

  const unitCost = Number(material.unitCost) || 0;

  return {
    ...ingredient,
    code: material.code,
    name: material.name,
    category: material.category,
    supplier: material.supplier,
    baseUom: material.baseUom,
    unitCost,
    qtyUsed,
    wastePercent,
    lineCost: effectiveQty(qtyUsed, wastePercent) * unitCost,
  };
}

function syncRecipeCosts(recipe: Recipe, materials: RawMaterial[]): Recipe {
  return {
    ...recipe,
    imageDataUrl: recipe.imageDataUrl || '',
    ingredients: recipe.ingredients.map((ingredient) =>
      syncIngredientCost(
        {
          ...ingredient,
          wastePercent: Number(ingredient.wastePercent) || 0,
        },
        materials,
      ),
    ),
  };
}

function emptyRecipe(): Recipe {
  return {
    id: uid(),
    code: createRecipeCode(),
    name: '',
    imageDataUrl: '',
    courseCategory: '',
    chefNote: '',
    prepTime: '',
    cookTime: '',
    batchYield: '',
    portionYield: 0,
    servingSize: '',
    cuisine: '',
    shelfLife: '',
    calories: '',
    allergens: '',
    plateGlass: '',
    createdDate: today(),
    createdBy: 'Chef Alex',
    level: '',
    equipmentNeeded: '',
    status: 'Draft',
    ingredients: [],
    preparation: '',
    cookingProcedure: '',
    plating: '',
    serviceNotes: '',
    updatedAt: Date.now(),
  };
}

async function compressImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();

    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to load image file.'));
    img.src = dataUrl;
  });

  const maxWidth = 1400;
  const maxHeight = 1000;
  const ratio = Math.min(maxWidth / image.width, maxHeight / image.height, 1);
  const width = Math.max(1, Math.round(image.width * ratio));
  const height = Math.max(1, Math.round(image.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) return dataUrl;

  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.76);
}

export default function RecipesPage() {
  const router = useRouter();
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [draft, setDraft] = useState<Recipe>(emptyRecipe());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [recipeSearch, setRecipeSearch] = useState('');
  const [materialSearch, setMaterialSearch] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [imageStatus, setImageStatus] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem(RAW_STORAGE_KEY);
    if (raw) {
      try {
        const parsed: RawMaterial[] = JSON.parse(raw);
        if (Array.isArray(parsed)) setRawMaterials(parsed);
      } catch {
        setRawMaterials([]);
      }
    }

    const savedRecipes = localStorage.getItem(RECIPE_STORAGE_KEY);
    if (savedRecipes) {
      try {
        const parsed: Recipe[] = JSON.parse(savedRecipes);
        if (Array.isArray(parsed)) setRecipes(parsed);
      } catch {
        setRecipes([]);
      }
    }

    setLoaded(true);
  }, []);

  const liveRecipes = useMemo(
    () => recipes.map((recipe) => syncRecipeCosts(recipe, rawMaterials)),
    [recipes, rawMaterials],
  );

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(RECIPE_STORAGE_KEY, JSON.stringify(liveRecipes));
  }, [loaded, liveRecipes]);

  const activeRawMaterials = useMemo(
    () => rawMaterials.filter((item) => item.status === 'Active'),
    [rawMaterials],
  );

  const filteredRawMaterials = useMemo(() => {
    const q = materialSearch.trim().toLowerCase();
    if (!q) return activeRawMaterials.slice(0, 12);

    return activeRawMaterials
      .filter((item) =>
        [item.code, item.name, item.category, item.brand, item.supplier, item.sku]
          .join(' ')
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 20);
  }, [activeRawMaterials, materialSearch]);

  const filteredRecipes = useMemo(() => {
    const q = recipeSearch.trim().toLowerCase();
    if (!q) return liveRecipes;

    return liveRecipes.filter((recipe) =>
      [
        recipe.code,
        recipe.name,
        recipe.courseCategory,
        recipe.cuisine,
        recipe.status,
        recipe.createdBy,
        recipe.ingredients.map((item) => item.name).join(' '),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [liveRecipes, recipeSearch]);

  const activeRecipes = useMemo(
    () => liveRecipes.filter((recipe) => recipe.status === 'Active').length,
    [liveRecipes],
  );

  const recipesWithImages = useMemo(
    () => liveRecipes.filter((recipe) => Boolean(recipe.imageDataUrl)).length,
    [liveRecipes],
  );

  function updateDraft<K extends keyof Recipe>(key: K, value: Recipe[K]) {
    setDraft((prev) => ({
      ...prev,
      [key]: value,
      updatedAt: Date.now(),
    }));
  }

  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file.');
      event.target.value = '';
      return;
    }

    try {
      setImageStatus('Compressing image...');
      const compressed = await compressImage(file);

      setDraft((prev) => ({
        ...prev,
        imageDataUrl: compressed,
        updatedAt: Date.now(),
      }));

      setImageStatus('Image uploaded and compressed.');
    } catch {
      alert('Image upload failed. Please try another image.');
      setImageStatus('');
    } finally {
      event.target.value = '';
      setTimeout(() => setImageStatus(''), 2500);
    }
  }

  function removeRecipeImage() {
    setDraft((prev) => ({
      ...prev,
      imageDataUrl: '',
      updatedAt: Date.now(),
    }));
  }

  function addIngredient(material: RawMaterial) {
    const alreadyAdded = draft.ingredients.some((item) => item.rawMaterialId === material.id);

    if (alreadyAdded) {
      alert('This product is already added to the recipe.');
      return;
    }

    const ingredient: RecipeIngredient = {
      id: uid(),
      rawMaterialId: material.id,
      code: material.code,
      name: material.name,
      category: material.category,
      supplier: material.supplier,
      baseUom: material.baseUom,
      unitCost: material.unitCost,
      qtyUsed: 0,
      wastePercent: 0,
      lineCost: 0,
    };

    setDraft((prev) => ({
      ...prev,
      ingredients: [...prev.ingredients, ingredient],
      updatedAt: Date.now(),
    }));

    setMaterialSearch('');
  }

  function updateIngredientQty(ingredientId: string, qtyUsed: number) {
    setDraft((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((item) => {
        if (item.id !== ingredientId) return item;

        const material = rawMaterials.find((rawMaterial) => rawMaterial.id === item.rawMaterialId);
        const currentUnitCost = Number(material?.unitCost ?? item.unitCost) || 0;
        const currentQty = Number(qtyUsed) || 0;
        const currentWaste = Number(item.wastePercent) || 0;

        return {
          ...item,
          code: material?.code ?? item.code,
          name: material?.name ?? item.name,
          category: material?.category ?? item.category,
          supplier: material?.supplier ?? item.supplier,
          baseUom: material?.baseUom ?? item.baseUom,
          unitCost: currentUnitCost,
          qtyUsed: currentQty,
          wastePercent: currentWaste,
          lineCost: effectiveQty(currentQty, currentWaste) * currentUnitCost,
        };
      }),
      updatedAt: Date.now(),
    }));
  }

  function updateIngredientWaste(ingredientId: string, wastePercent: number) {
    setDraft((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((item) => {
        if (item.id !== ingredientId) return item;

        const material = rawMaterials.find((rawMaterial) => rawMaterial.id === item.rawMaterialId);
        const currentUnitCost = Number(material?.unitCost ?? item.unitCost) || 0;
        const currentQty = Number(item.qtyUsed) || 0;
        const currentWaste = Number(wastePercent) || 0;

        return {
          ...item,
          code: material?.code ?? item.code,
          name: material?.name ?? item.name,
          category: material?.category ?? item.category,
          supplier: material?.supplier ?? item.supplier,
          baseUom: material?.baseUom ?? item.baseUom,
          unitCost: currentUnitCost,
          wastePercent: currentWaste,
          lineCost: effectiveQty(currentQty, currentWaste) * currentUnitCost,
        };
      }),
      updatedAt: Date.now(),
    }));
  }

  function removeIngredient(ingredientId: string) {
    setDraft((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((item) => item.id !== ingredientId),
      updatedAt: Date.now(),
    }));
  }

  function resetForm() {
    setDraft(emptyRecipe());
    setEditingId(null);
    setMaterialSearch('');
    setImageStatus('');
  }

  function saveRecipe() {
    if (!draft.name.trim()) {
      alert('Recipe name is required.');
      return;
    }

    if (!draft.courseCategory.trim()) {
      alert('Course category is required.');
      return;
    }

    const cleaned: Recipe = {
      ...draft,
      imageDataUrl: draft.imageDataUrl || '',
      name: draft.name.trim(),
      courseCategory: draft.courseCategory.trim(),
      chefNote: draft.chefNote.trim(),
      prepTime: draft.prepTime.trim(),
      cookTime: draft.cookTime.trim(),
      batchYield: draft.batchYield.trim(),
      portionYield: Number(draft.portionYield) || 0,
      servingSize: draft.servingSize.trim(),
      cuisine: draft.cuisine.trim(),
      shelfLife: draft.shelfLife.trim(),
      calories: draft.calories.trim(),
      allergens: draft.allergens.trim(),
      plateGlass: draft.plateGlass.trim(),
      createdBy: draft.createdBy.trim() || 'Chef Alex',
      level: draft.level.trim(),
      equipmentNeeded: draft.equipmentNeeded.trim(),
      preparation: draft.preparation.trim(),
      cookingProcedure: draft.cookingProcedure.trim(),
      plating: draft.plating.trim(),
      serviceNotes: draft.serviceNotes.trim(),
      ingredients: draft.ingredients.map((ingredient) => ({
        ...ingredient,
        qtyUsed: Number(ingredient.qtyUsed) || 0,
        wastePercent: Number(ingredient.wastePercent) || 0,
      })),
      updatedAt: Date.now(),
    };

    const costSynced = syncRecipeCosts(cleaned, rawMaterials);

    if (editingId) {
      setRecipes((prev) =>
        prev.map((recipe) => (recipe.id === editingId ? { ...costSynced, id: editingId } : recipe)),
      );
    } else {
      setRecipes((prev) => [
        { ...costSynced, id: uid(), code: costSynced.code || createRecipeCode() },
        ...prev,
      ]);
    }

    resetForm();
  }

  function editRecipe(recipe: Recipe) {
    setDraft(syncRecipeCosts(recipe, rawMaterials));
    setEditingId(recipe.id);
    setImageStatus('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function duplicateRecipe(recipe: Recipe) {
    const costSyncedRecipe = syncRecipeCosts(recipe, rawMaterials);

    const copy: Recipe = {
      ...costSyncedRecipe,
      id: uid(),
      code: createRecipeCode(),
      name: `${recipe.name} Copy`,
      status: 'Draft',
      updatedAt: Date.now(),
    };

    setRecipes((prev) => [copy, ...prev]);
  }

  function deleteRecipe(recipeId: string) {
    const recipe = recipes.find((item) => item.id === recipeId);
    if (!recipe) return;

    if (!confirm(`Delete recipe "${recipe.name}"?`)) return;

    setRecipes((prev) => prev.filter((item) => item.id !== recipeId));

    if (editingId === recipeId) resetForm();
  }

  function exportRecipePdf(recipe: Recipe) {
    const liveRecipe = syncRecipeCosts(recipe, rawMaterials);

    const ingredientRows = liveRecipe.ingredients
      .map(
        (item) => `
          <tr>
            <td>
              <strong>${escapeHtml(item.name)}</strong><br />
              <small>${escapeHtml(item.code)}</small>
            </td>
            <td>${escapeHtml(item.category || '—')}</td>
            <td>${item.qtyUsed} ${item.baseUom}</td>
            <td>${item.wastePercent || 0}%</td>
            <td>${effectiveQty(item.qtyUsed, item.wastePercent).toLocaleString('en-PH', {
              maximumFractionDigits: 3,
            })} ${item.baseUom}</td>
          </tr>
        `,
      )
      .join('');

    const imageBlock = liveRecipe.imageDataUrl
      ? `<img class="recipe-image" src="${liveRecipe.imageDataUrl}" alt="${escapeHtml(liveRecipe.name)}" />`
      : `<div class="recipe-image-placeholder">No recipe image uploaded</div>`;

    const html = `
      <!doctype html>
      <html>
        <head>
          <title>${escapeHtml(liveRecipe.name || 'Recipe Card')}</title>
          <style>
            @page {
              size: A4;
              margin: 16mm;
            }

            body {
              font-family: Arial, Helvetica, sans-serif;
              color: #171d1f;
              margin: 0;
              padding: 0;
            }

            header {
              border-bottom: 3px solid #d6a13a;
              padding-bottom: 14px;
              margin-bottom: 18px;
            }

            .eyebrow {
              color: #9b6a20;
              font-size: 11px;
              font-weight: 800;
              letter-spacing: 0.16em;
              text-transform: uppercase;
              margin: 0 0 6px;
            }

            h1 {
              margin: 0;
              font-size: 30px;
              letter-spacing: -0.04em;
            }

            h2 {
              margin: 22px 0 10px;
              font-size: 18px;
              border-bottom: 1px solid #ddd;
              padding-bottom: 6px;
            }

            .meta {
              margin-top: 8px;
              color: #555;
              font-size: 12px;
            }

            .recipe-image {
              width: 100%;
              max-height: 260px;
              object-fit: cover;
              border-radius: 14px;
              border: 1px solid #ddd;
              margin-bottom: 14px;
            }

            .recipe-image-placeholder {
              border: 1px dashed #bbb;
              border-radius: 14px;
              padding: 24px;
              color: #777;
              text-align: center;
              font-size: 12px;
              margin-bottom: 14px;
            }

            .info-grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 8px;
              margin-top: 10px;
            }

            .box {
              border: 1px solid #ddd;
              background: #fafafa;
              padding: 9px;
              font-size: 11px;
            }

            .box span {
              display: block;
              color: #777;
              font-size: 9px;
              text-transform: uppercase;
              letter-spacing: 0.08em;
              margin-bottom: 4px;
            }

            .box strong {
              font-size: 12px;
              color: #171d1f;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 10px;
            }

            th {
              background: #f7efe1;
              color: #171d1f;
              font-size: 10px;
              text-transform: uppercase;
              letter-spacing: 0.08em;
            }

            th,
            td {
              border: 1px solid #ddd;
              padding: 9px;
              text-align: left;
              vertical-align: top;
              font-size: 11px;
            }

            td strong {
              font-size: 12px;
            }

            small {
              color: #666;
              font-size: 10px;
            }

            .text-block {
              white-space: pre-wrap;
              border: 1px solid #ddd;
              background: #fafafa;
              padding: 10px;
              font-size: 11px;
              line-height: 1.55;
              margin-bottom: 8px;
            }

            footer {
              position: fixed;
              left: 0;
              right: 0;
              bottom: 0;
              border-top: 1px solid #ddd;
              padding-top: 8px;
              color: #555;
              font-size: 10px;
              display: flex;
              justify-content: space-between;
              gap: 12px;
            }
          </style>
        </head>
        <body>
          <header>
            <p class="eyebrow">Recipe Card</p>
            <h1>${escapeHtml(liveRecipe.name || 'Unsaved Recipe Draft')}</h1>
            <div class="meta">
              Recipe Code: ${escapeHtml(liveRecipe.code)} · Created By: ${escapeHtml(liveRecipe.createdBy || 'Chef Alex')} · Generated: ${new Date().toLocaleDateString('en-PH')}
            </div>
          </header>

          ${imageBlock}

          <h2>Recipe Information</h2>
          <div class="info-grid">
            <div class="box"><span>Course Category</span><strong>${escapeHtml(liveRecipe.courseCategory || '—')}</strong></div>
            <div class="box"><span>Prep Time</span><strong>${escapeHtml(liveRecipe.prepTime || '—')}</strong></div>
            <div class="box"><span>Cook Time</span><strong>${escapeHtml(liveRecipe.cookTime || '—')}</strong></div>
            <div class="box"><span>Batch Yield</span><strong>${escapeHtml(liveRecipe.batchYield || '—')}</strong></div>
            <div class="box"><span>Portion Yield</span><strong>${liveRecipe.portionYield || 0}</strong></div>
            <div class="box"><span>Serving Size</span><strong>${escapeHtml(liveRecipe.servingSize || '—')}</strong></div>
            <div class="box"><span>Cuisine</span><strong>${escapeHtml(liveRecipe.cuisine || '—')}</strong></div>
            <div class="box"><span>Shelf Life</span><strong>${escapeHtml(liveRecipe.shelfLife || '—')}</strong></div>
            <div class="box"><span>Calories</span><strong>${escapeHtml(liveRecipe.calories || '—')}</strong></div>
            <div class="box"><span>Allergens</span><strong>${escapeHtml(liveRecipe.allergens || '—')}</strong></div>
            <div class="box"><span>Plate / Glass</span><strong>${escapeHtml(liveRecipe.plateGlass || '—')}</strong></div>
            <div class="box"><span>Level</span><strong>${escapeHtml(liveRecipe.level || '—')}</strong></div>
            <div class="box"><span>Created Date</span><strong>${escapeHtml(liveRecipe.createdDate || '—')}</strong></div>
            <div class="box"><span>Status</span><strong>${escapeHtml(liveRecipe.status)}</strong></div>
            <div class="box"><span>Equipment Needed</span><strong>${escapeHtml(liveRecipe.equipmentNeeded || '—')}</strong></div>
          </div>

          <h2>Chef Note</h2>
          <div class="text-block">${escapeHtml(liveRecipe.chefNote || '—')}</div>

          <h2>Ingredients</h2>
          <table>
            <thead>
              <tr>
                <th>Ingredient</th>
                <th>Category</th>
                <th>Qty Used</th>
                <th>Waste %</th>
                <th>Total Qty</th>
              </tr>
            </thead>
            <tbody>
              ${ingredientRows || `<tr><td colspan="5" style="text-align:center;">No ingredients added.</td></tr>`}
            </tbody>
          </table>

          <h2>Preparation</h2>
          <div class="text-block">${escapeHtml(liveRecipe.preparation || '—')}</div>

          <h2>Cooking Procedure</h2>
          <div class="text-block">${escapeHtml(liveRecipe.cookingProcedure || '—')}</div>

          <h2>Plating</h2>
          <div class="text-block">${escapeHtml(liveRecipe.plating || '—')}</div>

          <h2>Service Notes</h2>
          <div class="text-block">${escapeHtml(liveRecipe.serviceNotes || '—')}</div>

          <footer>
            <span>Copyright © Chef Alex. Unauthorized duplication or distribution is prohibited.</span>
            <span>Recipe Card</span>
          </footer>

          <script>
            window.print();
          </script>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank', 'width=1100,height=900');
    if (!printWindow) return;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }

  return (
    <main className="recipes-page">
      <section className="recipes-hero">
        <div>
          <p className="recipes-eyebrow">Recipe System</p>
          <h1>Recipe Cards</h1>
          <p>Recipe documentation with masterlist-linked ingredients, waste allowance, image upload, and PDF export.</p>
        </div>

        <div className="recipes-hero-actions">
          <button type="button" className="recipes-link" onClick={() => router.back()}>
            Back
          </button>
          <Link href="/myrecipebook/raw-materials" className="recipes-link">
            Raw Materials
          </Link>
          <button type="button" className="recipes-link" onClick={() => exportRecipePdf(draft)}>
            Export Current PDF
          </button>
          <button type="button" className="recipes-primary" onClick={resetForm}>
            New Recipe
          </button>
        </div>
      </section>

      <section className="recipes-stats">
        <article>
          <span>Total Recipes</span>
          <strong>{liveRecipes.length}</strong>
        </article>
        <article>
          <span>Active</span>
          <strong>{activeRecipes}</strong>
        </article>
        <article>
          <span>Raw Materials</span>
          <strong>{activeRawMaterials.length}</strong>
        </article>
        <article>
          <span>With Images</span>
          <strong>{recipesWithImages}</strong>
        </article>
      </section>

      <section className="recipes-form-card">
        <div className="recipes-section-head">
          <div>
            <p className="recipes-eyebrow">{editingId ? 'Edit Recipe' : 'Create Recipe'}</p>
            <h2>{editingId ? 'Update Recipe Card' : 'New Recipe Card'}</h2>
          </div>
        </div>

        <div className="recipe-image-panel">
          <div className="recipe-image-preview">
            {draft.imageDataUrl ? (
              <img src={draft.imageDataUrl} alt={draft.name || 'Recipe preview'} />
            ) : (
              <span>No image uploaded</span>
            )}
          </div>

          <div className="recipe-image-actions">
            <label className="recipe-upload-label">
              Recipe Image
              <input type="file" accept="image/*" onChange={handleImageUpload} />
            </label>
            {draft.imageDataUrl && (
              <button type="button" className="recipes-secondary" onClick={removeRecipeImage}>
                Remove Image
              </button>
            )}
            {imageStatus && <p>{imageStatus}</p>}
          </div>
        </div>

        <div className="recipes-form-grid">
          <label>
            Recipe Code
            <input value={draft.code} onChange={(e) => updateDraft('code', e.target.value)} />
          </label>

          <label>
            Recipe Name
            <input value={draft.name} onChange={(e) => updateDraft('name', e.target.value)} />
          </label>

          <label>
            Course Category
            <input
              value={draft.courseCategory}
              onChange={(e) => updateDraft('courseCategory', e.target.value)}
            />
          </label>

          <label>
            Cuisine
            <input value={draft.cuisine} onChange={(e) => updateDraft('cuisine', e.target.value)} />
          </label>

          <label>
            Prep Time
            <input value={draft.prepTime} onChange={(e) => updateDraft('prepTime', e.target.value)} />
          </label>

          <label>
            Cook Time
            <input value={draft.cookTime} onChange={(e) => updateDraft('cookTime', e.target.value)} />
          </label>

          <label>
            Batch Yield
            <input value={draft.batchYield} onChange={(e) => updateDraft('batchYield', e.target.value)} />
          </label>

          <label>
            Portion Yield
            <input
              type="number"
              min={0}
              step="any"
              value={draft.portionYield}
              onChange={(e) => updateDraft('portionYield', Number(e.target.value))}
            />
          </label>

          <label>
            Serving Size
            <input
              value={draft.servingSize}
              onChange={(e) => updateDraft('servingSize', e.target.value)}
            />
          </label>

          <label>
            Shelf Life
            <input value={draft.shelfLife} onChange={(e) => updateDraft('shelfLife', e.target.value)} />
          </label>

          <label>
            Calories
            <input value={draft.calories} onChange={(e) => updateDraft('calories', e.target.value)} />
          </label>

          <label>
            Allergens
            <input value={draft.allergens} onChange={(e) => updateDraft('allergens', e.target.value)} />
          </label>

          <label>
            Plate / Glass
            <input value={draft.plateGlass} onChange={(e) => updateDraft('plateGlass', e.target.value)} />
          </label>

          <label>
            Created Date
            <input
              type="date"
              value={draft.createdDate}
              onChange={(e) => updateDraft('createdDate', e.target.value)}
            />
          </label>

          <label>
            Created By
            <input value={draft.createdBy} onChange={(e) => updateDraft('createdBy', e.target.value)} />
          </label>

          <label>
            Level
            <input value={draft.level} onChange={(e) => updateDraft('level', e.target.value)} />
          </label>

          <label>
            Status
            <select
              value={draft.status}
              onChange={(e) => updateDraft('status', e.target.value as Recipe['status'])}
            >
              <option value="Draft">Draft</option>
              <option value="Active">Active</option>
              <option value="Archived">Archived</option>
            </select>
          </label>

          <label className="recipes-span-2">
            Equipment Needed
            <textarea
              value={draft.equipmentNeeded}
              onChange={(e) => updateDraft('equipmentNeeded', e.target.value)}
              rows={3}
            />
          </label>

          <label className="recipes-span-2">
            Chef Note
            <textarea
              value={draft.chefNote}
              onChange={(e) => updateDraft('chefNote', e.target.value)}
              rows={3}
            />
          </label>
        </div>
      </section>

      <section className="recipes-form-card">
        <div className="recipes-section-head">
          <div>
            <p className="recipes-eyebrow">Ingredient Builder</p>
            <h2>Linked Ingredients</h2>
          </div>

          <input
            className="recipes-search"
            value={materialSearch}
            onChange={(e) => setMaterialSearch(e.target.value)}
            placeholder="Search raw material..."
          />
        </div>

        <div className="material-results">
          {filteredRawMaterials.map((material) => (
            <button key={material.id} type="button" onClick={() => addIngredient(material)}>
              <strong>{material.name}</strong>
              <span>
                {material.code} · {material.category} · {material.baseUom}
              </span>
            </button>
          ))}

          {filteredRawMaterials.length === 0 && (
            <div className="recipes-empty">No active raw materials found.</div>
          )}
        </div>

        <div className="recipes-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ingredient</th>
                <th>Category</th>
                <th>Qty Used</th>
                <th>Waste %</th>
                <th>Total Qty</th>
                <th>UOM</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {draft.ingredients.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name}</strong>
                    <span>{item.code}</span>
                  </td>
                  <td>{item.category}</td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={item.qtyUsed}
                      onChange={(e) => updateIngredientQty(item.id, Number(e.target.value))}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={item.wastePercent}
                      onChange={(e) => updateIngredientWaste(item.id, Number(e.target.value))}
                    />
                  </td>
                  <td>
                    {effectiveQty(item.qtyUsed, item.wastePercent).toLocaleString('en-PH', {
                      maximumFractionDigits: 3,
                    })}
                  </td>
                  <td>{item.baseUom}</td>
                  <td>
                    <button type="button" className="recipes-small-btn" onClick={() => removeIngredient(item.id)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}

              {draft.ingredients.length === 0 && (
                <tr>
                  <td colSpan={7} className="recipes-empty">
                    No ingredients added.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="recipe-note-panel">
          <strong>Costing rule:</strong> Recipe Card stays cost-free. Recipe Costing uses linked raw material unit costs and computes quantity with waste allowance.
        </div>
      </section>

      <section className="recipes-form-card">
        <div className="recipes-section-head">
          <div>
            <p className="recipes-eyebrow">Method</p>
            <h2>Procedure</h2>
          </div>
        </div>

        <div className="recipes-form-grid">
          <label className="recipes-span-2">
            Preparation
            <textarea
              value={draft.preparation}
              onChange={(e) => updateDraft('preparation', e.target.value)}
              rows={5}
            />
          </label>

          <label className="recipes-span-2">
            Cooking Procedure
            <textarea
              value={draft.cookingProcedure}
              onChange={(e) => updateDraft('cookingProcedure', e.target.value)}
              rows={5}
            />
          </label>

          <label className="recipes-span-2">
            Plating
            <textarea value={draft.plating} onChange={(e) => updateDraft('plating', e.target.value)} rows={4} />
          </label>

          <label className="recipes-span-2">
            Service Notes
            <textarea
              value={draft.serviceNotes}
              onChange={(e) => updateDraft('serviceNotes', e.target.value)}
              rows={4}
            />
          </label>
        </div>

        <div className="recipes-actions">
          <button type="button" className="recipes-primary" onClick={saveRecipe}>
            {editingId ? 'Save Changes' : 'Save Recipe'}
          </button>
          <button type="button" className="recipes-secondary" onClick={resetForm}>
            Clear
          </button>
        </div>
      </section>

      <section className="recipes-table-card">
        <div className="recipes-section-head">
          <div>
            <p className="recipes-eyebrow">Recipe Database</p>
            <h2>Saved Recipes</h2>
          </div>

          <input
            className="recipes-search"
            value={recipeSearch}
            onChange={(e) => setRecipeSearch(e.target.value)}
            placeholder="Search recipe, course, cuisine, ingredient..."
          />
        </div>

        <div className="recipes-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Recipe</th>
                <th>Course</th>
                <th>Status</th>
                <th>Ingredients</th>
                <th>Image</th>
                <th>Updated</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filteredRecipes.map((recipe) => (
                <tr key={recipe.id}>
                  <td>
                    <strong>{recipe.name}</strong>
                    <span>{recipe.code}</span>
                  </td>
                  <td>{recipe.courseCategory}</td>
                  <td>
                    <em className={`status-${recipe.status.toLowerCase()}`}>{recipe.status}</em>
                  </td>
                  <td>{recipe.ingredients.length}</td>
                  <td>{recipe.imageDataUrl ? 'Uploaded' : '—'}</td>
                  <td>{new Date(recipe.updatedAt).toLocaleDateString('en-PH')}</td>
                  <td>
                    <div className="recipes-row-actions">
                      <button type="button" onClick={() => exportRecipePdf(recipe)}>
                        PDF
                      </button>
                      <button type="button" onClick={() => editRecipe(recipe)}>
                        Edit
                      </button>
                      <button type="button" onClick={() => duplicateRecipe(recipe)}>
                        Duplicate
                      </button>
                      <button type="button" onClick={() => deleteRecipe(recipe.id)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredRecipes.length === 0 && (
                <tr>
                  <td colSpan={7} className="recipes-empty">
                    No recipes found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <style jsx>{`
        .recipes-page {
          width: min(1320px, calc(100% - 32px));
          margin: 0 auto;
          padding: 112px 0 64px;
          color: #171d1f;
        }

        .recipes-hero,
        .recipes-form-card,
        .recipes-table-card,
        .recipes-stats article {
          border: 1px solid rgba(214, 161, 58, 0.18);
          background: rgba(255, 255, 255, 0.78);
          box-shadow: 0 22px 70px rgba(11, 15, 16, 0.1);
          backdrop-filter: blur(16px);
        }

        .recipes-hero {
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

        .recipes-eyebrow {
          margin: 0 0 10px;
          color: #9b6a20;
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.18em;
          text-transform: uppercase;
        }

        .recipes-hero h1,
        .recipes-section-head h2 {
          margin: 0;
          color: #171d1f;
          letter-spacing: -0.07em;
        }

        .recipes-hero h1 {
          font-size: clamp(48px, 8vw, 112px);
          line-height: 0.86;
        }

        .recipes-hero p:not(.recipes-eyebrow) {
          max-width: 660px;
          margin: 18px 0 0;
          color: rgba(23, 29, 31, 0.68);
          font-size: 15px;
          line-height: 1.7;
          font-weight: 650;
        }

        .recipes-hero-actions,
        .recipes-actions,
        .recipes-row-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .recipes-primary,
        .recipes-secondary,
        .recipes-link,
        .recipes-row-actions button,
        .recipes-small-btn {
          min-height: 42px;
          padding: 0 16px;
          border-radius: 999px;
          border: 1px solid rgba(214, 161, 58, 0.22);
          cursor: pointer;
          text-decoration: none;
          font-size: 13px;
          font-weight: 900;
        }

        .recipes-primary {
          color: #171d1f;
          background: linear-gradient(135deg, #f0b94a, #d6a13a);
          box-shadow: 0 12px 34px rgba(214, 161, 58, 0.22);
        }

        .recipes-secondary,
        .recipes-link,
        .recipes-row-actions button,
        .recipes-small-btn {
          color: #171d1f;
          background: rgba(255, 255, 255, 0.78);
        }

        .recipes-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .recipes-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 18px;
        }

        .recipes-stats article {
          padding: 18px;
          border-radius: 22px;
        }

        .recipes-stats span {
          display: block;
          margin-bottom: 8px;
          color: rgba(23, 29, 31, 0.62);
          font-size: 12px;
          font-weight: 850;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .recipes-stats strong {
          display: block;
          color: #171d1f;
          font-size: clamp(22px, 2.5vw, 34px);
          line-height: 1;
          font-weight: 950;
          letter-spacing: -0.05em;
        }

        .recipes-form-card,
        .recipes-table-card {
          padding: clamp(18px, 3vw, 30px);
          border-radius: 34px;
          margin-bottom: 18px;
        }

        .recipes-section-head {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          align-items: flex-end;
          margin-bottom: 20px;
        }

        .recipes-section-head h2 {
          font-size: clamp(32px, 4vw, 62px);
          line-height: 0.94;
        }

        .recipes-form-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }

        .recipe-image-panel {
          display: grid;
          grid-template-columns: minmax(260px, 0.8fr) minmax(0, 1.2fr);
          gap: 18px;
          align-items: center;
          margin-bottom: 18px;
        }

        .recipe-image-preview {
          min-height: 220px;
          display: grid;
          place-items: center;
          overflow: hidden;
          border-radius: 24px;
          border: 1px solid rgba(214, 161, 58, 0.18);
          background: rgba(255, 255, 255, 0.62);
        }

        .recipe-image-preview img {
          width: 100%;
          height: 100%;
          max-height: 320px;
          object-fit: cover;
          display: block;
        }

        .recipe-image-preview span {
          color: rgba(23, 29, 31, 0.56);
          font-weight: 800;
        }

        .recipe-image-actions {
          display: grid;
          gap: 12px;
        }

        .recipe-image-actions p {
          margin: 0;
          color: rgba(23, 29, 31, 0.62);
          font-size: 13px;
          font-weight: 700;
        }

        label,
        .recipe-upload-label {
          display: grid;
          gap: 8px;
          color: rgba(23, 29, 31, 0.68);
          font-size: 12px;
          font-weight: 850;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }

        input,
        select,
        textarea {
          width: 100%;
          border: 1px solid rgba(23, 29, 31, 0.14);
          border-radius: 14px;
          padding: 12px;
          color: #171d1f;
          background: rgba(255, 255, 255, 0.86);
          font-size: 14px;
          outline: none;
        }

        textarea {
          resize: vertical;
        }

        input:focus,
        select:focus,
        textarea:focus {
          border-color: rgba(214, 161, 58, 0.55);
          box-shadow: 0 0 0 4px rgba(214, 161, 58, 0.12);
        }

        .recipes-span-2 {
          grid-column: span 2;
        }

        .recipes-actions {
          margin-top: 18px;
        }

        .recipes-search {
          max-width: 380px;
        }

        .material-results {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
          margin-bottom: 18px;
        }

        .material-results button {
          padding: 14px;
          border-radius: 18px;
          border: 1px solid rgba(214, 161, 58, 0.14);
          background: rgba(255, 255, 255, 0.72);
          cursor: pointer;
          text-align: left;
        }

        .material-results strong {
          display: block;
          color: #171d1f;
          font-size: 14px;
          font-weight: 900;
        }

        .material-results span {
          display: block;
          margin-top: 6px;
          color: rgba(23, 29, 31, 0.58);
          font-size: 12px;
          line-height: 1.4;
        }

        .recipe-note-panel {
          margin-top: 14px;
          padding: 14px 16px;
          border-radius: 18px;
          border: 1px solid rgba(214, 161, 58, 0.16);
          background: rgba(255, 255, 255, 0.72);
          color: rgba(23, 29, 31, 0.68);
          font-size: 13.5px;
          line-height: 1.55;
        }

        .recipe-note-panel strong {
          color: #171d1f;
        }

        .recipes-table-wrap {
          overflow-x: auto;
        }

        table {
          width: 100%;
          min-width: 980px;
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

        td input {
          max-width: 120px;
          padding: 8px 10px;
        }

        em {
          display: inline-flex;
          min-height: 28px;
          align-items: center;
          padding: 0 10px;
          border-radius: 999px;
          font-style: normal;
          font-size: 12px;
          font-weight: 900;
        }

        .status-active {
          color: #14532d;
          background: rgba(34, 197, 94, 0.12);
        }

        .status-draft {
          color: #713f12;
          background: rgba(245, 158, 11, 0.14);
        }

        .status-archived {
          color: #7f1d1d;
          background: rgba(239, 68, 68, 0.12);
        }

        .recipes-empty {
          padding: 18px;
          border-radius: 18px;
          text-align: center;
          color: rgba(23, 29, 31, 0.58);
          background: rgba(255, 255, 255, 0.72);
          font-weight: 700;
        }

        @media (max-width: 1040px) {
          .recipes-stats,
          .recipes-form-grid,
          .material-results {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .recipe-image-panel {
            grid-template-columns: 1fr;
          }

          .recipes-span-2 {
            grid-column: span 2;
          }
        }

        @media (max-width: 720px) {
          .recipes-page {
            width: min(100% - 24px, 1320px);
            padding-top: 96px;
          }

          .recipes-hero,
          .recipes-section-head {
            display: grid;
          }

          .recipes-stats,
          .recipes-form-grid,
          .material-results {
            grid-template-columns: 1fr;
          }

          .recipes-span-2 {
            grid-column: auto;
          }

          .recipes-search {
            max-width: none;
          }
        }
      `}</style>
    </main>
  );
}
