'use client';

import Link from 'next/link';
import type { ChangeEvent, CSSProperties, FormEvent, MouseEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from '../../../lib/myrecipebook-auth';

import { auth, getRecipeBookAccessToken } from '../../../lib/myrecipebook-auth';
import {
  isRecipeFieldBlank,
  parseRecipeCommand,
  recipeCompletionFields,
  recipeCompletionPatch,
} from '../../../lib/recipe-completion';
import {
  MY_RECIPE_BOOK_OWNER_UID,
  deleteRecipe as deleteRecipeRecord,
  saveRecipe as saveRecipeRecord,
  subscribeRawMaterials,
  subscribeRecipes,
  subscribeStaffRecipes,
  syncStaffRecipesFromOwner,
} from '../../../lib/myrecipebook-data';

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

type ActionToastVariant = 'navigation' | 'export' | 'save' | 'action' | 'danger';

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

type ProtectedRecipeAction =
  | 'edit'
  | 'duplicate'
  | 'delete';

type ProtectedActionRequest = {
  action: ProtectedRecipeAction;
  recipeId: string;
  recipeName: string;
};

type StaffRecipeIngredient = Pick<
  RecipeIngredient,
  | 'id'
  | 'code'
  | 'name'
  | 'category'
  | 'baseUom'
  | 'qtyUsed'
  | 'wastePercent'
>;

type StaffRecipe = Omit<Recipe, 'ingredients'> & {
  ingredients: StaffRecipeIngredient[];
};

const RECIPE_PAGE_SIZE = 5;
const STAFF_VIEWER_EMAIL = 'forza.system101@gmail.com';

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

function normalizeStaffRecipe(recipe: StaffRecipe): Recipe {
  return {
    id: recipe.id,
    code: recipe.code,
    name: recipe.name,
    imageDataUrl: recipe.imageDataUrl || '',
    courseCategory: recipe.courseCategory,
    chefNote: recipe.chefNote,
    prepTime: recipe.prepTime,
    cookTime: recipe.cookTime,
    batchYield: recipe.batchYield,
    portionYield: Number(recipe.portionYield) || 0,
    servingSize: recipe.servingSize,
    cuisine: recipe.cuisine,
    shelfLife: recipe.shelfLife,
    calories: recipe.calories,
    allergens: recipe.allergens,
    plateGlass: recipe.plateGlass,
    createdDate: recipe.createdDate,
    createdBy: recipe.createdBy,
    level: recipe.level,
    equipmentNeeded: recipe.equipmentNeeded,
    status: recipe.status,
    ingredients: Array.isArray(recipe.ingredients)
      ? recipe.ingredients.map((ingredient) => ({
          id: ingredient.id,
          rawMaterialId: '',
          code: ingredient.code,
          name: ingredient.name,
          category: ingredient.category,
          supplier: '',
          baseUom: ingredient.baseUom,
          unitCost: 0,
          qtyUsed: Number(ingredient.qtyUsed) || 0,
          wastePercent: Number(ingredient.wastePercent) || 0,
          lineCost: 0,
        }))
      : [],
    preparation: recipe.preparation,
    cookingProcedure: recipe.cookingProcedure,
    plating: recipe.plating,
    serviceNotes: recipe.serviceNotes,
    updatedAt: Number(recipe.updatedAt) || 0,
  };
}

function effectiveQty(qtyUsed: number, wastePercent: number) {
  const qty = Number(qtyUsed) || 0;
  const waste = Number(wastePercent) || 0;
  return qty + qty * (waste / 100);
}

function syncIngredientCost(
  ingredient: RecipeIngredient,
  materials: RawMaterial[],
): RecipeIngredient {
  const material = materials.find(
    (item) => item.id === ingredient.rawMaterialId,
  );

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

function syncRecipeCosts(
  recipe: Recipe,
  materials: RawMaterial[],
): Recipe {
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
    reader.onerror = () =>
      reject(new Error('Unable to read image file.'));

    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();

    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Unable to load image file.'));

    img.src = dataUrl;
  });

  const targetWidth = 1200;
  const targetHeight = 630;
  const targetRatio = targetWidth / targetHeight;
  const sourceRatio = image.width / image.height;

  let sourceWidth = image.width;
  let sourceHeight = image.height;
  let sourceX = 0;
  let sourceY = 0;

  if (sourceRatio > targetRatio) {
    sourceWidth = image.height * targetRatio;
    sourceX = (image.width - sourceWidth) / 2;
  } else if (sourceRatio < targetRatio) {
    sourceHeight = image.width / targetRatio;
    sourceY = (image.height - sourceHeight) / 2;
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const context = canvas.getContext('2d');

  if (!context) return dataUrl;

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, targetWidth, targetHeight);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';

  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    targetWidth,
    targetHeight,
  );

  return canvas.toDataURL('image/jpeg', 0.82);
}

export default function RecipesPage() {
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);

  const [userId, setUserId] = useState<string | null>(null);
  const [isStaffViewer, setIsStaffViewer] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [materialsLoaded, setMaterialsLoaded] = useState(false);
  const [recipesLoaded, setRecipesLoaded] = useState(false);

  const [draft, setDraft] = useState<Recipe>(emptyRecipe());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [recipeSearch, setRecipeSearch] = useState('');
  const [recipeCommand, setRecipeCommand] = useState('');
  const [completionBusy, setCompletionBusy] = useState(false);
  const [completionStatus, setCompletionStatus] = useState('');
  const [isRecipeDatabaseOpen, setIsRecipeDatabaseOpen] =
    useState(true);

  const [recipePage, setRecipePage] = useState(1);
  const [materialSearch, setMaterialSearch] = useState('');
  const [imageStatus, setImageStatus] = useState('');

  const [actionToast, setActionToast] =
    useState<ActionToast | null>(null);

  const [clickBurst, setClickBurst] =
    useState<ClickBurst | null>(null);

  const [viewingRecipe, setViewingRecipe] =
    useState<Recipe | null>(null);

  const [protectedAction, setProtectedAction] =
    useState<ProtectedActionRequest | null>(null);

  const [actionPassword, setActionPassword] =
    useState('');

  const [actionPasswordError, setActionPasswordError] =
    useState(false);

  const [protectedActionBusy, setProtectedActionBusy] =
    useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const actionTimerRef = useRef<number | null>(null);

  const router = useRouter();
  const correctPassword = 'TH9999';

  useEffect(() => {
    let unsubscribeMaterials: (() => void) | null = null;
    let unsubscribeRecipes: (() => void) | null = null;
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

      const staffViewer =
        user?.email?.trim().toLowerCase() ===
        STAFF_VIEWER_EMAIL;

      setRawMaterials([]);
      setRecipes([]);
      setUserId(user?.uid ?? null);
      setIsStaffViewer(staffViewer);
      setAuthReady(true);
      setMaterialsLoaded(false);
      setRecipesLoaded(false);

      setDraft(emptyRecipe());
      setEditingId(null);
      setRecipeSearch('');
      setRecipePage(1);
      setMaterialSearch('');
      setImageStatus('');
      setViewingRecipe(null);
      setProtectedAction(null);
      setActionPassword('');
      setActionPasswordError(false);
      setProtectedActionBusy(false);

      if (!user) {
        router.replace('/myrecipebook');
        return;
      }

      const authenticatedUid = user.uid;

      void (async () => {
        try {
          if (
            !active ||
            auth.currentUser?.uid !== authenticatedUid
          ) {
            return;
          }

          if (staffViewer) {
            /*
             * Staff never subscribes to Raw Materials.
             * The sanitized staff_recipes collection already contains
             * only the recipe fields required for read-only viewing.
             */
            setMaterialsLoaded(true);

            unsubscribeRecipes = subscribeStaffRecipes<StaffRecipe>(
              MY_RECIPE_BOOK_OWNER_UID,
              (items) => {
                if (
                  !active ||
                  auth.currentUser?.uid !== authenticatedUid
                ) {
                  return;
                }

                const sortedItems = items
                  .map(normalizeStaffRecipe)
                  .sort(
                    (a, b) =>
                      (Number(b.updatedAt) || 0) -
                      (Number(a.updatedAt) || 0),
                  );

                setRecipes(sortedItems);
                setRecipesLoaded(true);
              },
              (error) => {
                console.error(
                  'Staff Recipes realtime subscription failed:',
                  error,
                );

                if (
                  active &&
                  auth.currentUser?.uid === authenticatedUid
                ) {
                  alert(
                    'Unable to load the staff Recipe Library. Please check your connection and database permissions.',
                  );
                }
              },
            );

            return;
          }

          unsubscribeMaterials =
            subscribeRawMaterials<RawMaterial>(
              authenticatedUid,
              (items) => {
                if (
                  !active ||
                  auth.currentUser?.uid !== authenticatedUid
                ) {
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
                  'Recipe Raw Materials realtime subscription failed:',
                  error,
                );

                if (
                  active &&
                  auth.currentUser?.uid === authenticatedUid
                ) {
                  alert(
                    'Unable to load your Raw Materials from the database. Please check your connection and database permissions.',
                  );
                }
              },
            );

          unsubscribeRecipes = subscribeRecipes<Recipe>(
            authenticatedUid,
            (items) => {
              if (
                !active ||
                auth.currentUser?.uid !== authenticatedUid
              ) {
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
                'Recipes realtime subscription failed:',
                error,
              );

              if (
                active &&
                auth.currentUser?.uid === authenticatedUid
              ) {
                alert(
                  'Unable to load your Recipes from the database. Please check your connection and database permissions.',
                );
              }
            },
          );

          /*
           * Only the established Recipe Book owner backfills the
           * sanitized staff_recipes collection for recipes that
           * already existed before Staff Viewer was introduced.
           * This runs independently and cannot block owner Recipes.
           */
          if (authenticatedUid === MY_RECIPE_BOOK_OWNER_UID) {
            void syncStaffRecipesFromOwner(authenticatedUid).catch(
              (error) => {
                console.error(
                  'Unable to synchronize Staff Recipe Viewer records:',
                  error,
                );
              },
            );
          }
        } catch (error) {
          console.error(
            'Recipe Book data preparation failed:',
            error,
          );

          if (
            active &&
            auth.currentUser?.uid === authenticatedUid
          ) {
            alert(
              'Unable to prepare your existing Recipe Book data for this account. Your browser data has not been deleted or changed.',
            );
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

  const liveRecipes = useMemo(
    () =>
      recipes.map((recipe) =>
        syncRecipeCosts(recipe, rawMaterials),
      ),
    [recipes, rawMaterials],
  );


  const activeRawMaterials = useMemo(
    () =>
      rawMaterials.filter(
        (item) => item.status === 'Active',
      ),
    [rawMaterials],
  );

  const filteredRawMaterials = useMemo(() => {
    const q = materialSearch.trim().toLowerCase();

    if (!q) {
      return activeRawMaterials.slice(0, 12);
    }

    return activeRawMaterials
      .filter((item) =>
        [
          item.code,
          item.name,
          item.category,
          item.brand,
          item.supplier,
          item.sku,
        ]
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
        recipe.ingredients
          .map((item) => item.name)
          .join(' '),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [liveRecipes, recipeSearch]);

  const totalRecipePages = Math.max(
    1,
    Math.ceil(
      filteredRecipes.length / RECIPE_PAGE_SIZE,
    ),
  );

  const paginatedRecipes = useMemo(() => {
    const start =
      (recipePage - 1) * RECIPE_PAGE_SIZE;

    return filteredRecipes.slice(
      start,
      start + RECIPE_PAGE_SIZE,
    );
  }, [filteredRecipes, recipePage]);

  useEffect(() => {
    setRecipePage(1);
  }, [recipeSearch]);

  useEffect(() => {
    if (recipePage > totalRecipePages) {
      setRecipePage(totalRecipePages);
    }
  }, [recipePage, totalRecipePages]);

  const activeRecipes = useMemo(
    () =>
      liveRecipes.filter(
        (recipe) => recipe.status === 'Active',
      ).length,
    [liveRecipes],
  );

  const recipesWithImages = useMemo(
    () =>
      liveRecipes.filter((recipe) =>
        Boolean(recipe.imageDataUrl),
      ).length,
    [liveRecipes],
  );

  function getPointerPosition(
    event: MouseEvent<HTMLElement>,
  ) {
    const rect =
      event.currentTarget.getBoundingClientRect();

    return {
      x:
        event.clientX ||
        rect.left + rect.width / 2,
      y:
        event.clientY ||
        rect.top + rect.height / 2,
    };
  }

  function getToastMessage(
    variant: ActionToastVariant,
  ) {
    if (variant === 'navigation') {
      return 'Opening linked recipe module...';
    }

    if (variant === 'export') {
      return 'Preparing recipe PDF...';
    }

    if (variant === 'save') {
      return 'Saving recipe card record...';
    }

    if (variant === 'danger') {
      return 'Action selected. Please confirm if prompted.';
    }

    return 'Action confirmed.';
  }

  function triggerClickFeedback(
    event: MouseEvent<HTMLElement>,
    label: string,
    variant: ActionToastVariant = 'action',
  ) {
    const { x, y } = getPointerPosition(event);
    const id = Date.now();

    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }

    if (burstTimerRef.current) {
      window.clearTimeout(burstTimerRef.current);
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
      message: getToastMessage(variant),
    });

    burstTimerRef.current =
      window.setTimeout(() => {
        setClickBurst((current) =>
          current?.id === id ? null : current,
        );
      }, 980);

    toastTimerRef.current =
      window.setTimeout(() => {
        setActionToast((current) =>
          current?.id === id ? null : current,
        );
      }, 1550);
  }

  function runAnimatedAction(
    event: MouseEvent<HTMLElement>,
    label: string,
    variant: ActionToastVariant,
    action: () => void,
    delay = 280,
  ) {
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
        action();
      }, delay);
  }

  function openAnimatedLink(
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
    label: string,
  ) {
    event.preventDefault();

    runAnimatedAction(
      event,
      label,
      'navigation',
      () => router.push(href),
      520,
    );
  }

  function updateDraft<
    K extends keyof Recipe,
  >(key: K, value: Recipe[K]) {
    setDraft((prev) => ({
      ...prev,
      [key]: value,
      updatedAt: Date.now(),
    }));
  }

  async function handleImageUpload(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    if (isStaffViewer) return;
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert(
        'Please upload a valid image file.',
      );

      event.target.value = '';
      return;
    }

    try {
      setImageStatus(
        'Compressing image...',
      );

      const compressed =
        await compressImage(file);

      setDraft((prev) => ({
        ...prev,
        imageDataUrl: compressed,
        updatedAt: Date.now(),
      }));

      setImageStatus(
        'Image uploaded, compressed, and resized to 1200 × 630 px.',
      );
    } catch {
      alert(
        'Image upload failed. Please try another image.',
      );

      setImageStatus('');
    } finally {
      event.target.value = '';

      setTimeout(
        () => setImageStatus(''),
        2500,
      );
    }
  }

  function removeRecipeImage() {
    if (isStaffViewer) return;
    setDraft((prev) => ({
      ...prev,
      imageDataUrl: '',
      updatedAt: Date.now(),
    }));
  }

  function addIngredient(
    material: RawMaterial,
  ) {
    if (isStaffViewer) return;
    const alreadyAdded =
      draft.ingredients.some(
        (item) =>
          item.rawMaterialId === material.id,
      );

    if (alreadyAdded) {
      alert(
        'This product is already added to the recipe.',
      );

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
      ingredients: [
        ...prev.ingredients,
        ingredient,
      ],
      updatedAt: Date.now(),
    }));

    setMaterialSearch('');
  }

  function updateIngredientQty(
    ingredientId: string,
    qtyUsed: number,
  ) {
    if (isStaffViewer) return;
    setDraft((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map(
        (item) => {
          if (item.id !== ingredientId) {
            return item;
          }

          const material =
            rawMaterials.find(
              (rawMaterial) =>
                rawMaterial.id ===
                item.rawMaterialId,
            );

          const currentUnitCost =
            Number(
              material?.unitCost ??
                item.unitCost,
            ) || 0;

          const currentQty =
            Number(qtyUsed) || 0;

          const currentWaste =
            Number(item.wastePercent) || 0;

          return {
            ...item,
            code:
              material?.code ??
              item.code,
            name:
              material?.name ??
              item.name,
            category:
              material?.category ??
              item.category,
            supplier:
              material?.supplier ??
              item.supplier,
            baseUom:
              material?.baseUom ??
              item.baseUom,
            unitCost: currentUnitCost,
            qtyUsed: currentQty,
            wastePercent:
              currentWaste,
            lineCost:
              effectiveQty(
                currentQty,
                currentWaste,
              ) * currentUnitCost,
          };
        },
      ),
      updatedAt: Date.now(),
    }));
  }

  function updateIngredientWaste(
    ingredientId: string,
    wastePercent: number,
  ) {
    if (isStaffViewer) return;
    setDraft((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map(
        (item) => {
          if (item.id !== ingredientId) {
            return item;
          }

          const material =
            rawMaterials.find(
              (rawMaterial) =>
                rawMaterial.id ===
                item.rawMaterialId,
            );

          const currentUnitCost =
            Number(
              material?.unitCost ??
                item.unitCost,
            ) || 0;

          const currentQty =
            Number(item.qtyUsed) || 0;

          const currentWaste =
            Number(wastePercent) || 0;

          return {
            ...item,
            code:
              material?.code ??
              item.code,
            name:
              material?.name ??
              item.name,
            category:
              material?.category ??
              item.category,
            supplier:
              material?.supplier ??
              item.supplier,
            baseUom:
              material?.baseUom ??
              item.baseUom,
            unitCost: currentUnitCost,
            wastePercent:
              currentWaste,
            lineCost:
              effectiveQty(
                currentQty,
                currentWaste,
              ) * currentUnitCost,
          };
        },
      ),
      updatedAt: Date.now(),
    }));
  }

  function removeIngredient(
    ingredientId: string,
  ) {
    if (isStaffViewer) return;
    setDraft((prev) => ({
      ...prev,
      ingredients:
        prev.ingredients.filter(
          (item) =>
            item.id !== ingredientId,
        ),
      updatedAt: Date.now(),
    }));
  }

  function resetForm() {
    document.querySelectorAll<HTMLDetailsElement>('[data-mrb-editor="recipes"]').forEach(el => { el.open = true; });
    setDraft(emptyRecipe());
    setEditingId(null);
    setMaterialSearch('');
    setImageStatus('');
  }

  async function saveRecipe() {
    if (isStaffViewer) return;
    if (!userId) {
      alert(
        'Please sign in to your Google account before saving a Recipe.',
      );

      return;
    }

    if (!draft.name.trim()) {
      alert('Recipe name is required.');
      return;
    }

    if (!draft.courseCategory.trim()) {
      alert(
        'Course category is required.',
      );

      return;
    }

    const cleaned: Recipe = {
      ...draft,
      imageDataUrl:
        draft.imageDataUrl || '',
      name: draft.name.trim(),
      courseCategory:
        draft.courseCategory.trim(),
      chefNote:
        draft.chefNote.trim(),
      prepTime:
        draft.prepTime.trim(),
      cookTime:
        draft.cookTime.trim(),
      batchYield:
        draft.batchYield.trim(),
      portionYield:
        Number(draft.portionYield) ||
        0,
      servingSize:
        draft.servingSize.trim(),
      cuisine:
        draft.cuisine.trim(),
      shelfLife:
        draft.shelfLife.trim(),
      calories:
        draft.calories.trim(),
      allergens:
        draft.allergens.trim(),
      plateGlass:
        draft.plateGlass.trim(),
      createdBy:
        draft.createdBy.trim() ||
        'Chef Alex',
      level:
        draft.level.trim(),
      equipmentNeeded:
        draft.equipmentNeeded.trim(),
      preparation:
        draft.preparation.trim(),
      cookingProcedure:
        draft.cookingProcedure.trim(),
      plating:
        draft.plating.trim(),
      serviceNotes:
        draft.serviceNotes.trim(),
      ingredients:
        draft.ingredients.map(
          (ingredient) => ({
            ...ingredient,
            qtyUsed:
              Number(
                ingredient.qtyUsed,
              ) || 0,
            wastePercent:
              Number(
                ingredient.wastePercent,
              ) || 0,
          }),
        ),
      updatedAt: Date.now(),
    };

    const costSynced =
      syncRecipeCosts(
        cleaned,
        rawMaterials,
      );

    const recipeToSave: Recipe =
      editingId
        ? {
            ...costSynced,
            id: editingId,
          }
        : {
            ...costSynced,
            id: uid(),
            code:
              costSynced.code ||
              createRecipeCode(),
          };

    try {
      await saveRecipeRecord(
        userId,
        recipeToSave,
      );

      resetForm();
    } catch (error) {
      console.error(
        'Unable to save Recipe:',
        error,
      );

      alert(
        'Unable to save the Recipe. Please try again.',
      );
    }
  }

  async function completeRecipe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (completionBusy || !recipesLoaded || isStaffViewer || userId !== MY_RECIPE_BOOK_OWNER_UID) return;

    const code = parseRecipeCommand(recipeCommand);
    if (!code) {
      setCompletionStatus('Enter COMPLETE RECIPE followed by the recipe code.');
      return;
    }

    const matches = recipes.filter((recipe) => recipe.code?.trim().toUpperCase() === code);
    if (matches.length !== 1) {
      setCompletionStatus(matches.length ? `Multiple recipes use ${code}.` : `Recipe ${code} was not found.`);
      return;
    }

    const [recipe] = matches;
    if (editingId === recipe.id) {
      setCompletionStatus('Save or close the open recipe edit before completing it.');
      return;
    }

    if (recipeCompletionFields.every((field) => !isRecipeFieldBlank(field, recipe[field]))) {
      setCompletionStatus(`Recipe ${code} already has all completion fields filled.`);
      return;
    }

    setCompletionBusy(true);
    setCompletionStatus(`Completing ${code}…`);
    try {
      const token = await getRecipeBookAccessToken();
      if (!token) throw new Error('Sign in again to complete a recipe.');

      const source = {
        code: recipe.code,
        name: recipe.name,
        ingredients: recipe.ingredients.map(({ name, qtyUsed, baseUom, wastePercent }) => ({
          name, qtyUsed, baseUom, wastePercent,
        })),
        ...Object.fromEntries(recipeCompletionFields.map((field) => [field, recipe[field]])),
      };
      const response = await fetch('/api/myrecipebook/complete', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(source),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to complete the recipe.');

      const patch = recipeCompletionPatch(recipe, result.fields);
      const filled = Object.keys(patch).length;
      if (!filled) {
        setCompletionStatus(`The saved source did not support any additions for ${code}.`);
        return;
      }

      if (auth.currentUser?.uid !== userId) throw new Error('Your sign-in changed. Run the command again.');
      const previousVersion = Number(recipe.updatedAt) || 0;
      const saved = await saveRecipeRecord(userId, {
        ...recipe,
        ...patch,
        updatedAt: Math.max(Date.now(), previousVersion + 1),
      }, previousVersion);
      setRecipes((current) => current.map((item) =>
        item.id === saved.id && (Number(item.updatedAt) || 0) < saved.updatedAt ? saved : item,
      ));
      setViewingRecipe((current) => current?.id === saved.id ? saved : current);
      const remaining = recipeCompletionFields.filter((field) => isRecipeFieldBlank(field, saved[field])).length;
      setCompletionStatus(`Saved ${filled} ${filled === 1 ? 'field' : 'fields'} for ${code}.${
        remaining ? ` ${remaining} still need source details.` : ''
      }`);
    } catch (error) {
      setCompletionStatus(error instanceof Error ? error.message : 'Unable to complete the recipe.');
    } finally {
      setCompletionBusy(false);
    }
  }

  function viewRecipe(
    recipe: Recipe,
  ) {
    setViewingRecipe(
      syncRecipeCosts(
        recipe,
        rawMaterials,
      ),
    );
  }

  function closeRecipeView() {
    setViewingRecipe(null);
  }

  function requestProtectedAction(
    action: ProtectedRecipeAction,
    recipe: Recipe,
  ) {
    if (isStaffViewer) return;
    setProtectedAction({
      action,
      recipeId: recipe.id,
      recipeName: recipe.name,
    });
    setActionPassword('');
    setActionPasswordError(false);
    setProtectedActionBusy(false);
  }

  function closeProtectedAction() {
    if (protectedActionBusy) return;

    setProtectedAction(null);
    setActionPassword('');
    setActionPasswordError(false);
  }

  async function confirmProtectedAction() {
    if (
      !protectedAction ||
      protectedActionBusy
    ) {
      return;
    }

    if (
      actionPassword.trim() !==
      correctPassword
    ) {
      setActionPasswordError(true);
      setActionPassword('');
      return;
    }

    const recipe =
      liveRecipes.find(
        (item) =>
          item.id ===
          protectedAction.recipeId,
      ) ?? null;

    if (!recipe) {
      alert(
        'This recipe is no longer available. The protected action was cancelled.',
      );
      closeProtectedAction();
      return;
    }

    const requestedAction =
      protectedAction.action;

    if (requestedAction === 'edit') {
      setProtectedAction(null);
      setActionPassword('');
      setActionPasswordError(false);
      editRecipe(recipe);
      return;
    }

    setProtectedActionBusy(true);

    try {
      if (requestedAction === 'duplicate') {
        await duplicateRecipe(recipe);
      } else {
        await deleteRecipe(recipe.id);
      }
    } finally {
      setProtectedActionBusy(false);
      setProtectedAction(null);
      setActionPassword('');
      setActionPasswordError(false);
    }
  }

  function editRecipe(
    recipe: Recipe,
  ) {
    if (isStaffViewer) return;
    setDraft(
      syncRecipeCosts(
        recipe,
        rawMaterials,
      ),
    );

    setEditingId(recipe.id);
    document.querySelectorAll<HTMLDetailsElement>('[data-mrb-editor="recipes"]').forEach(el => { el.open = true; });
    setImageStatus('');

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  async function duplicateRecipe(
    recipe: Recipe,
  ) {
    if (isStaffViewer) return;
    if (!userId) {
      alert(
        'Please sign in to your Google account before duplicating a Recipe.',
      );

      return;
    }

    const costSyncedRecipe =
      syncRecipeCosts(
        recipe,
        rawMaterials,
      );

    const copy: Recipe = {
      ...costSyncedRecipe,
      id: uid(),
      code: createRecipeCode(),
      name: `${recipe.name} Copy`,
      status: 'Draft',
      updatedAt: Date.now(),
    };

    try {
      await saveRecipeRecord(
        userId,
        copy,
      );
    } catch (error) {
      console.error(
        'Unable to duplicate Recipe:',
        error,
      );

      alert(
        'Unable to duplicate the Recipe. Please try again.',
      );
    }
  }

  async function deleteRecipe(
    recipeId: string,
  ) {
    if (isStaffViewer) return;
    if (!userId) {
      alert(
        'Please sign in to your Google account before deleting a Recipe.',
      );

      return;
    }

    const recipe = recipes.find(
      (item) => item.id === recipeId,
    );

    if (!recipe) return;

    if (
      !confirm(
        `Delete recipe "${recipe.name}"?`,
      )
    ) {
      return;
    }

    try {
      await deleteRecipeRecord(
        userId,
        recipeId,
      );

      if (editingId === recipeId) {
        resetForm();
      }
    } catch (error) {
      console.error(
        'Unable to delete Recipe:',
        error,
      );

      alert(
        'Unable to delete the Recipe. Please try again.',
      );
    }
  }

  function exportRecipePdf(
    recipe: Recipe,
  ) {
    const liveRecipe =
      syncRecipeCosts(
        recipe,
        rawMaterials,
      );

    const ingredientRows =
      liveRecipe.ingredients
        .map(
          (item) => `
          <tr>
            <td>
              <strong>${escapeHtml(
                item.name,
              )}</strong><br />
              <small>${escapeHtml(
                item.code,
              )}</small>
            </td>
            <td>
              ${escapeHtml(
                item.category || '—',
              )}
            </td>
            <td>
              ${item.qtyUsed}
              ${item.baseUom}
            </td>
            <td>
              ${
                item.wastePercent || 0
              }%
            </td>
            <td>
              ${effectiveQty(
                item.qtyUsed,
                item.wastePercent,
              ).toLocaleString(
                'en-PH',
                {
                  maximumFractionDigits: 3,
                },
              )}
              ${item.baseUom}
            </td>
          </tr>
        `,
        )
        .join('');

    const imageBlock =
      liveRecipe.imageDataUrl
        ? `<img
            class="recipe-image"
            src="${liveRecipe.imageDataUrl}"
            alt="${escapeHtml(
              liveRecipe.name,
            )}"
          />`
        : `<div class="recipe-image-placeholder">
            No recipe image uploaded
          </div>`;

    const html = `
      <!doctype html>
      <html>
        <head>
          <title>
            ${escapeHtml(
              liveRecipe.name ||
                'Recipe Card',
            )}
          </title>

          <style>
            @page {
              size: A4;
              margin: 10mm 10mm 12mm;
            }

            * {
              box-sizing: border-box;
            }

            body {
              font-family: Arial, Helvetica, sans-serif;
              color: #171d1f;
              margin: 0;
              padding: 0;
              font-size: 10.5px;
              line-height: 1.35;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }

            header {
              border-bottom: 2px solid #d6a13a;
              padding-bottom: 8px;
              margin-bottom: 10px;
              break-inside: avoid;
              page-break-inside: avoid;
            }

            .eyebrow {
              color: #9b6a20;
              font-size: 9px;
              font-weight: 800;
              letter-spacing: 0.14em;
              text-transform: uppercase;
              margin: 0 0 3px;
            }

            h1 {
              margin: 0;
              font-size: 24px;
              line-height: 1.08;
              letter-spacing: -0.04em;
            }

            h2 {
              margin: 12px 0 5px;
              font-size: 15px;
              line-height: 1.2;
              border-bottom: 1px solid #ddd;
              padding-bottom: 3px;
              break-after: avoid;
              page-break-after: avoid;
            }

            .meta {
              margin-top: 4px;
              color: #555;
              font-size: 10px;
              line-height: 1.3;
            }

            .recipe-image {
              display: block;
              width: 68%;
              height: auto;
              aspect-ratio: 1200 / 630;
              object-fit: cover;
              border-radius: 9px;
              border: 1px solid #ddd;
              margin: 0 auto 8px;
              break-inside: avoid;
              page-break-inside: avoid;
            }

            .recipe-image-placeholder {
              border: 1px dashed #bbb;
              border-radius: 9px;
              padding: 10px;
              color: #777;
              text-align: center;
              font-size: 9px;
              margin-bottom: 8px;
              break-inside: avoid;
              page-break-inside: avoid;
            }

            .info-grid {
              display: grid;
              grid-template-columns: repeat(4, minmax(0, 1fr));
              gap: 4px;
              margin-top: 5px;
              break-inside: auto;
              page-break-inside: auto;
            }

            .box {
              border: 1px solid #ddd;
              background: #fafafa;
              padding: 5px 6px;
              font-size: 9px;
              line-height: 1.25;
              min-width: 0;
              break-inside: avoid;
              page-break-inside: avoid;
            }

            .box span {
              display: block;
              color: #777;
              font-size: 9px;
              text-transform: uppercase;
              letter-spacing: 0.06em;
              margin-bottom: 2px;
            }

            .box strong {
              display: block;
              font-size: 10px;
              line-height: 1.25;
              color: #171d1f;
              overflow-wrap: anywhere;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 5px;
              font-size: 10px;
            }

            thead {
              display: table-header-group;
            }

            tr {
              break-inside: avoid;
              page-break-inside: avoid;
            }

            th {
              background: #f7efe1;
              color: #171d1f;
              font-size: 8px;
              text-transform: uppercase;
              letter-spacing: 0.05em;
              line-height: 1.2;
            }

            th,
            td {
              border: 1px solid #ddd;
              padding: 4px 5px;
              text-align: left;
              vertical-align: top;
              font-size: 9px;
              line-height: 1.3;
            }

            td strong {
              font-size: 10px;
            }

            small {
              color: #666;
              font-size: 9px;
            }

            .text-block {
              white-space: pre-wrap;
              border: 1px solid #ddd;
              background: #fafafa;
              padding: 6px 7px;
              font-size: 10.5px;
              line-height: 1.38;
              margin-bottom: 4px;
              overflow-wrap: anywhere;
              orphans: 3;
              widows: 3;
            }

            footer {
              position: fixed;
              left: 0;
              right: 0;
              bottom: 0;
              border-top: 1px solid #ddd;
              padding-top: 4px;
              color: #555;
              font-size: 8px;
              line-height: 1.2;
              display: flex;
              justify-content: space-between;
              gap: 8px;
            }
          </style>
        </head>

        <body>
          <header>
            <p class="eyebrow">
              Recipe Card
            </p>

            <h1>
              ${escapeHtml(
                liveRecipe.name ||
                  'Unsaved Recipe Draft',
              )}
            </h1>

            <div class="meta">
              Recipe Code:
              ${escapeHtml(
                liveRecipe.code,
              )}
              · Created By:
              ${escapeHtml(
                liveRecipe.createdBy ||
                  'Chef Alex',
              )}
              · Generated:
              ${new Date().toLocaleDateString(
                'en-PH',
              )}
            </div>
          </header>

          ${imageBlock}

          <h2>Recipe Information</h2>

          <div class="info-grid">
            <div class="box">
              <span>
                Course Category
              </span>
              <strong>
                ${escapeHtml(
                  liveRecipe.courseCategory ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>Prep Time</span>
              <strong>
                ${escapeHtml(
                  liveRecipe.prepTime ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>Cook Time</span>
              <strong>
                ${escapeHtml(
                  liveRecipe.cookTime ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>
                Batch Yield
              </span>
              <strong>
                ${escapeHtml(
                  liveRecipe.batchYield ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>
                Portion Yield
              </span>
              <strong>
                ${
                  liveRecipe.portionYield ||
                  0
                }
              </strong>
            </div>

            <div class="box">
              <span>
                Serving Size
              </span>
              <strong>
                ${escapeHtml(
                  liveRecipe.servingSize ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>Cuisine</span>
              <strong>
                ${escapeHtml(
                  liveRecipe.cuisine ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>
                Shelf Life
              </span>
              <strong>
                ${escapeHtml(
                  liveRecipe.shelfLife ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>Calories</span>
              <strong>
                ${escapeHtml(
                  liveRecipe.calories ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>Allergens</span>
              <strong>
                ${escapeHtml(
                  liveRecipe.allergens ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>
                Plate / Glass
              </span>
              <strong>
                ${escapeHtml(
                  liveRecipe.plateGlass ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>Level</span>
              <strong>
                ${escapeHtml(
                  liveRecipe.level ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>
                Created Date
              </span>
              <strong>
                ${escapeHtml(
                  liveRecipe.createdDate ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>Status</span>
              <strong>
                ${escapeHtml(
                  liveRecipe.status,
                )}
              </strong>
            </div>

            <div class="box">
              <span>
                Equipment Needed
              </span>
              <strong>
                ${escapeHtml(
                  liveRecipe.equipmentNeeded ||
                    '—',
                )}
              </strong>
            </div>
          </div>

          <h2>Chef Note</h2>

          <div class="text-block">
            ${escapeHtml(
              liveRecipe.chefNote || '—',
            )}
          </div>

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
              ${
                ingredientRows ||
                `<tr>
                  <td
                    colspan="5"
                    style="text-align:center;"
                  >
                    No ingredients added.
                  </td>
                </tr>`
              }
            </tbody>
          </table>

          <h2>Preparation</h2>

          <div class="text-block">
            ${escapeHtml(
              liveRecipe.preparation ||
                '—',
            )}
          </div>

          <h2>
            Cooking Procedure
          </h2>

          <div class="text-block">
            ${escapeHtml(
              liveRecipe.cookingProcedure ||
                '—',
            )}
          </div>

          <h2>Plating</h2>

          <div class="text-block">
            ${escapeHtml(
              liveRecipe.plating || '—',
            )}
          </div>

          <h2>Service Notes</h2>

          <div class="text-block">
            ${escapeHtml(
              liveRecipe.serviceNotes ||
                '—',
            )}
          </div>

          <footer>
            <span>
              Copyright © Chef Alex.
              Unauthorized duplication or distribution is prohibited.
            </span>

            <span>Recipe Card</span>
          </footer>

          <script>
            window.print();
          </script>
        </body>
      </html>
    `;

    const printWindow = window.open(
      '',
      '_blank',
      'width=1100,height=900',
    );

    if (!printWindow) return;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }


  function exportAllRecipesPdf() {
    if (isStaffViewer) return;

    if (!liveRecipes.length) {
      alert(
        'No saved recipes are available to export.',
      );
      return;
    }

    const recipeSections =
      liveRecipes
        .map((recipe) => {
          const liveRecipe =
            syncRecipeCosts(
              recipe,
              rawMaterials,
            );

    const ingredientRows =
      liveRecipe.ingredients
        .map(
          (item) => `
          <tr>
            <td>
              <strong>${escapeHtml(
                item.name,
              )}</strong><br />
              <small>${escapeHtml(
                item.code,
              )}</small>
            </td>
            <td>
              ${escapeHtml(
                item.category || '—',
              )}
            </td>
            <td>
              ${item.qtyUsed}
              ${item.baseUom}
            </td>
            <td>
              ${
                item.wastePercent || 0
              }%
            </td>
            <td>
              ${effectiveQty(
                item.qtyUsed,
                item.wastePercent,
              ).toLocaleString(
                'en-PH',
                {
                  maximumFractionDigits: 3,
                },
              )}
              ${item.baseUom}
            </td>
          </tr>
        `,
        )
        .join('');

    const imageBlock =
      liveRecipe.imageDataUrl
        ? `<img
            class="recipe-image"
            src="${liveRecipe.imageDataUrl}"
            alt="${escapeHtml(
              liveRecipe.name,
            )}"
          />`
        : `<div class="recipe-image-placeholder">
            No recipe image uploaded
          </div>`;

          return `
            <section class="recipe-document">

          <header>
            <p class="eyebrow">
              Recipe Card
            </p>

            <h1>
              ${escapeHtml(
                liveRecipe.name ||
                  'Unsaved Recipe Draft',
              )}
            </h1>

            <div class="meta">
              Recipe Code:
              ${escapeHtml(
                liveRecipe.code,
              )}
              · Created By:
              ${escapeHtml(
                liveRecipe.createdBy ||
                  'Chef Alex',
              )}
              · Generated:
              ${new Date().toLocaleDateString(
                'en-PH',
              )}
            </div>
          </header>

          ${imageBlock}

          <h2>Recipe Information</h2>

          <div class="info-grid">
            <div class="box">
              <span>
                Course Category
              </span>
              <strong>
                ${escapeHtml(
                  liveRecipe.courseCategory ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>Prep Time</span>
              <strong>
                ${escapeHtml(
                  liveRecipe.prepTime ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>Cook Time</span>
              <strong>
                ${escapeHtml(
                  liveRecipe.cookTime ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>
                Batch Yield
              </span>
              <strong>
                ${escapeHtml(
                  liveRecipe.batchYield ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>
                Portion Yield
              </span>
              <strong>
                ${
                  liveRecipe.portionYield ||
                  0
                }
              </strong>
            </div>

            <div class="box">
              <span>
                Serving Size
              </span>
              <strong>
                ${escapeHtml(
                  liveRecipe.servingSize ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>Cuisine</span>
              <strong>
                ${escapeHtml(
                  liveRecipe.cuisine ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>
                Shelf Life
              </span>
              <strong>
                ${escapeHtml(
                  liveRecipe.shelfLife ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>Calories</span>
              <strong>
                ${escapeHtml(
                  liveRecipe.calories ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>Allergens</span>
              <strong>
                ${escapeHtml(
                  liveRecipe.allergens ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>
                Plate / Glass
              </span>
              <strong>
                ${escapeHtml(
                  liveRecipe.plateGlass ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>Level</span>
              <strong>
                ${escapeHtml(
                  liveRecipe.level ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>
                Created Date
              </span>
              <strong>
                ${escapeHtml(
                  liveRecipe.createdDate ||
                    '—',
                )}
              </strong>
            </div>

            <div class="box">
              <span>Status</span>
              <strong>
                ${escapeHtml(
                  liveRecipe.status,
                )}
              </strong>
            </div>

            <div class="box">
              <span>
                Equipment Needed
              </span>
              <strong>
                ${escapeHtml(
                  liveRecipe.equipmentNeeded ||
                    '—',
                )}
              </strong>
            </div>
          </div>

          <h2>Chef Note</h2>

          <div class="text-block">
            ${escapeHtml(
              liveRecipe.chefNote || '—',
            )}
          </div>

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
              ${
                ingredientRows ||
                `<tr>
                  <td
                    colspan="5"
                    style="text-align:center;"
                  >
                    No ingredients added.
                  </td>
                </tr>`
              }
            </tbody>
          </table>

          <h2>Preparation</h2>

          <div class="text-block">
            ${escapeHtml(
              liveRecipe.preparation ||
                '—',
            )}
          </div>

          <h2>
            Cooking Procedure
          </h2>

          <div class="text-block">
            ${escapeHtml(
              liveRecipe.cookingProcedure ||
                '—',
            )}
          </div>

          <h2>Plating</h2>

          <div class="text-block">
            ${escapeHtml(
              liveRecipe.plating || '—',
            )}
          </div>

          <h2>Service Notes</h2>

          <div class="text-block">
            ${escapeHtml(
              liveRecipe.serviceNotes ||
                '—',
            )}
          </div>

          <footer>
            <span>
              Copyright © Chef Alex.
              Unauthorized duplication or distribution is prohibited.
            </span>

            <span>Recipe Card</span>
          </footer>
            </section>
          `;
        })
        .join('');

    const html = `
      <!doctype html>
      <html>
        <head>
          <title>All Recipes - Recipe Book</title>

          <style>
            @page {
              size: A4;
              margin: 10mm 10mm 12mm;
            }

            * {
              box-sizing: border-box;
            }

            body {
              font-family: Arial, Helvetica, sans-serif;
              color: #171d1f;
              margin: 0;
              padding: 0;
              font-size: 10.5px;
              line-height: 1.35;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }

            header {
              border-bottom: 2px solid #d6a13a;
              padding-bottom: 8px;
              margin-bottom: 10px;
              break-inside: avoid;
              page-break-inside: avoid;
            }

            .eyebrow {
              color: #9b6a20;
              font-size: 9px;
              font-weight: 800;
              letter-spacing: 0.14em;
              text-transform: uppercase;
              margin: 0 0 3px;
            }

            h1 {
              margin: 0;
              font-size: 24px;
              line-height: 1.08;
              letter-spacing: -0.04em;
            }

            h2 {
              margin: 12px 0 5px;
              font-size: 15px;
              line-height: 1.2;
              border-bottom: 1px solid #ddd;
              padding-bottom: 3px;
              break-after: avoid;
              page-break-after: avoid;
            }

            .meta {
              margin-top: 4px;
              color: #555;
              font-size: 10px;
              line-height: 1.3;
            }

            .recipe-image {
              display: block;
              width: 68%;
              height: auto;
              aspect-ratio: 1200 / 630;
              object-fit: cover;
              border-radius: 9px;
              border: 1px solid #ddd;
              margin: 0 auto 8px;
              break-inside: avoid;
              page-break-inside: avoid;
            }

            .recipe-image-placeholder {
              border: 1px dashed #bbb;
              border-radius: 9px;
              padding: 10px;
              color: #777;
              text-align: center;
              font-size: 9px;
              margin-bottom: 8px;
              break-inside: avoid;
              page-break-inside: avoid;
            }

            .info-grid {
              display: grid;
              grid-template-columns: repeat(4, minmax(0, 1fr));
              gap: 4px;
              margin-top: 5px;
              break-inside: auto;
              page-break-inside: auto;
            }

            .box {
              border: 1px solid #ddd;
              background: #fafafa;
              padding: 5px 6px;
              font-size: 9px;
              line-height: 1.25;
              min-width: 0;
              break-inside: avoid;
              page-break-inside: avoid;
            }

            .box span {
              display: block;
              color: #777;
              font-size: 9px;
              text-transform: uppercase;
              letter-spacing: 0.06em;
              margin-bottom: 2px;
            }

            .box strong {
              display: block;
              font-size: 10px;
              line-height: 1.25;
              color: #171d1f;
              overflow-wrap: anywhere;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 5px;
              font-size: 10px;
            }

            thead {
              display: table-header-group;
            }

            tr {
              break-inside: avoid;
              page-break-inside: avoid;
            }

            th {
              background: #f7efe1;
              color: #171d1f;
              font-size: 8px;
              text-transform: uppercase;
              letter-spacing: 0.05em;
              line-height: 1.2;
            }

            th,
            td {
              border: 1px solid #ddd;
              padding: 4px 5px;
              text-align: left;
              vertical-align: top;
              font-size: 9px;
              line-height: 1.3;
            }

            td strong {
              font-size: 10px;
            }

            small {
              color: #666;
              font-size: 9px;
            }

            .text-block {
              white-space: pre-wrap;
              border: 1px solid #ddd;
              background: #fafafa;
              padding: 6px 7px;
              font-size: 10.5px;
              line-height: 1.38;
              margin-bottom: 4px;
              overflow-wrap: anywhere;
              orphans: 3;
              widows: 3;
            }

            footer {
              position: fixed;
              left: 0;
              right: 0;
              bottom: 0;
              border-top: 1px solid #ddd;
              padding-top: 4px;
              color: #555;
              font-size: 8px;
              line-height: 1.2;
              display: flex;
              justify-content: space-between;
              gap: 8px;
            }


            .recipe-document {
              break-before: page;
              page-break-before: always;
            }

            .recipe-document:first-child {
              break-before: auto;
              page-break-before: auto;
            }

            .recipe-document footer {
              position: static;
              margin-top: 8px;
            }
          </style>
        </head>

        <body>
          ${recipeSections}

          <script>
            const recipeImages =
              Array.from(document.images);

            Promise.all(
              recipeImages.map(
                (image) =>
                  image.complete
                    ? Promise.resolve()
                    : new Promise((resolve) => {
                        image.addEventListener(
                          'load',
                          resolve,
                          { once: true },
                        );

                        image.addEventListener(
                          'error',
                          resolve,
                          { once: true },
                        );
                      }),
              ),
            ).then(() => {
              window.print();
            });
          </script>
        </body>
      </html>
    `;

    const printWindow = window.open(
      '',
      '_blank',
      'width=1100,height=900',
    );

    if (!printWindow) return;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }

  function renderRecipeView() {
    if (!viewingRecipe) return null;

    const recipe =
      liveRecipes.find(
        (item) => item.id === viewingRecipe.id,
      ) ?? viewingRecipe;

    return (
      <div
        className="recipes-modal-backdrop"
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            closeRecipeView();
          }
        }}
      >
        <section
          className="recipes-view-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="recipe-view-title"
        >
          <div className="recipes-modal-head">
            <div>
              <p className="recipes-eyebrow">
                Read-Only Recipe View
              </p>

              <h2 id="recipe-view-title">
                {recipe.name || 'Recipe'}
              </h2>

              <p className="recipes-modal-subtitle">
                {recipe.code} · {recipe.status}
              </p>
            </div>

            <button
              type="button"
              className="recipes-modal-close recipes-ui-control"
              onClick={closeRecipeView}
              aria-label="Close recipe view"
            >
              Close
            </button>
          </div>

          {recipe.imageDataUrl ? (
            <div className="recipes-view-image">
              <img
                src={recipe.imageDataUrl}
                alt={
                  recipe.name ||
                  'Recipe image'
                }
              />
            </div>
          ) : null}

          <div className="recipes-view-grid">
            <div>
              <span>Course Category</span>
              <strong>
                {recipe.courseCategory || '—'}
              </strong>
            </div>

            <div>
              <span>Cuisine</span>
              <strong>
                {recipe.cuisine || '—'}
              </strong>
            </div>

            <div>
              <span>Prep Time</span>
              <strong>
                {recipe.prepTime || '—'}
              </strong>
            </div>

            <div>
              <span>Cook Time</span>
              <strong>
                {recipe.cookTime || '—'}
              </strong>
            </div>

            <div>
              <span>Batch Yield</span>
              <strong>
                {recipe.batchYield || '—'}
              </strong>
            </div>

            <div>
              <span>Portion Yield</span>
              <strong>
                {recipe.portionYield || 0}
              </strong>
            </div>

            <div>
              <span>Serving Size</span>
              <strong>
                {recipe.servingSize || '—'}
              </strong>
            </div>

            <div>
              <span>Shelf Life</span>
              <strong>
                {recipe.shelfLife || '—'}
              </strong>
            </div>

            <div>
              <span>Calories</span>
              <strong>
                {recipe.calories || '—'}
              </strong>
            </div>

            <div>
              <span>Allergens</span>
              <strong>
                {recipe.allergens || '—'}
              </strong>
            </div>

            <div>
              <span>Plate / Glass</span>
              <strong>
                {recipe.plateGlass || '—'}
              </strong>
            </div>

            <div>
              <span>Level</span>
              <strong>
                {recipe.level || '—'}
              </strong>
            </div>

            <div>
              <span>Created Date</span>
              <strong>
                {recipe.createdDate || '—'}
              </strong>
            </div>

            <div>
              <span>Created By</span>
              <strong>
                {recipe.createdBy || 'Chef Alex'}
              </strong>
            </div>
          </div>

          <div className="recipes-view-section">
            <h3>Chef Note</h3>
            <p>{recipe.chefNote || '—'}</p>
          </div>

          <div className="recipes-view-section">
            <h3>Equipment Needed</h3>
            <p>
              {recipe.equipmentNeeded || '—'}
            </p>
          </div>

          <div className="recipes-view-section">
            <h3>Ingredients</h3>

            <div className="recipes-view-table-wrap">
              <table className="recipes-view-table">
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
                  {recipe.ingredients.map(
                    (ingredient) => (
                      <tr key={ingredient.id}>
                        <td>
                          <strong>
                            {ingredient.name}
                          </strong>
                          <span>
                            {ingredient.code}
                          </span>
                        </td>
                        <td>
                          {ingredient.category ||
                            '—'}
                        </td>
                        <td>
                          {ingredient.qtyUsed}{' '}
                          {ingredient.baseUom}
                        </td>
                        <td>
                          {ingredient.wastePercent ||
                            0}
                          %
                        </td>
                        <td>
                          {effectiveQty(
                            ingredient.qtyUsed,
                            ingredient.wastePercent,
                          ).toLocaleString(
                            'en-PH',
                            {
                              maximumFractionDigits: 3,
                            },
                          )}{' '}
                          {ingredient.baseUom}
                        </td>
                      </tr>
                    ),
                  )}

                  {recipe.ingredients.length ===
                    0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="recipes-empty"
                      >
                        No ingredients added.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="recipes-view-section">
            <h3>Preparation</h3>
            <p>
              {recipe.preparation || '—'}
            </p>
          </div>

          <div className="recipes-view-section">
            <h3>Cooking Procedure</h3>
            <p>
              {recipe.cookingProcedure || '—'}
            </p>
          </div>

          <div className="recipes-view-section">
            <h3>Plating</h3>
            <p>{recipe.plating || '—'}</p>
          </div>

          <div className="recipes-view-section">
            <h3>Service Notes</h3>
            <p>
              {recipe.serviceNotes || '—'}
            </p>
          </div>
        </section>
      </div>
    );
  }

  function renderProtectedActionDialog() {
    if (!protectedAction) return null;

    const actionLabel =
      protectedAction.action === 'edit'
        ? 'Edit'
        : protectedAction.action ===
            'duplicate'
          ? 'Duplicate'
          : 'Delete';

    return (
      <div
        className="recipes-modal-backdrop recipes-modal-backdrop--guard"
        role="presentation"
        onMouseDown={(event) => {
          if (
            event.target === event.currentTarget &&
            !protectedActionBusy
          ) {
            closeProtectedAction();
          }
        }}
      >
        <section
          className="recipes-guard-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="recipe-guard-title"
        >
          <div
            className="recipes-guard-lock"
            aria-hidden="true"
          >
            <span />
          </div>

          <p className="recipes-eyebrow">
            Protected Recipe Action
          </p>

          <h2 id="recipe-guard-title">
            Password Required
          </h2>

          <p className="recipes-guard-copy">
            Enter your My Recipe Book password to{' '}
            <strong>
              {actionLabel.toLowerCase()}
            </strong>{' '}
            “{protectedAction.recipeName}”.
          </p>

          <input
            type="password"
            className="recipes-guard-input"
            value={actionPassword}
            onChange={(event) => {
              setActionPassword(
                event.target.value,
              );

              if (actionPasswordError) {
                setActionPasswordError(false);
              }
            }}
            onKeyDown={(event) => {
              if (
                event.key === 'Enter' &&
                !protectedActionBusy
              ) {
                void confirmProtectedAction();
              }
            }}
            placeholder="Enter Password"
            autoFocus
            disabled={protectedActionBusy}
            aria-invalid={actionPasswordError}
          />

          {actionPasswordError && (
            <p className="recipes-guard-error">
              Incorrect password. Action cancelled
              until the correct password is entered.
            </p>
          )}

          <div className="recipes-guard-actions">
            <button
              type="button"
              className="recipes-secondary recipes-ui-control"
              onClick={closeProtectedAction}
              disabled={protectedActionBusy}
            >
              Cancel
            </button>

            <button
              type="button"
              className={
                protectedAction.action ===
                'delete'
                  ? 'recipes-primary recipes-ui-control recipes-ui-control--danger'
                  : 'recipes-primary recipes-ui-control recipes-ui-control--primary'
              }
              onClick={() =>
                void confirmProtectedAction()
              }
              disabled={protectedActionBusy}
            >
              {protectedActionBusy
                ? 'Checking...'
                : `Unlock ${actionLabel}`}
            </button>
          </div>
        </section>
      </div>
    );
  }

  function renderActionFeedback() {
    return (
      <>
        {clickBurst && (
          <div
            key={`burst-${clickBurst.id}`}
            className="recipes-click-fireworks"
            style={
              {
                '--burst-x': `${clickBurst.x}px`,
                '--burst-y': `${clickBurst.y}px`,
              } as CSSProperties
            }
            aria-hidden="true"
          >
            {Array.from({
              length: 18,
            }).map((_, index) => (
              <span
                key={`${clickBurst.id}-${index}`}
                style={
                  {
                    '--i': index,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        )}

        {actionToast && (
          <div
            key={`toast-${actionToast.id}`}
            className={`recipes-action-toast recipes-action-toast--${actionToast.variant}`}
            role="status"
          >
            <div
              className="recipes-action-toast__fireworks"
              aria-hidden="true"
            >
              {Array.from({
                length: 18,
              }).map((_, index) => (
                <span
                  key={`${actionToast.id}-toast-${index}`}
                  style={
                    {
                      '--i': index,
                    } as CSSProperties
                  }
                />
              ))}
            </div>

            <div
              className="recipes-action-toast__icon"
              aria-hidden="true"
            >
              {actionToast.variant ===
              'navigation'
                ? '→'
                : actionToast.variant ===
                    'export'
                  ? 'PDF'
                  : actionToast.variant ===
                      'save'
                    ? '✓'
                    : actionToast.variant ===
                        'danger'
                      ? '!'
                      : '✦'}
            </div>

            <div className="recipes-action-toast__copy">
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
    !recipesLoaded
  ) {
    return <div className="mrb-loading" role="status"><span />Loading workspace… <button type="button" onClick={() => window.location.reload()}>Retry</button></div>;
  }

  return (
    <main className="recipes-page">
      <section className="recipes-hero">
        <div>
          <p className="recipes-eyebrow">
            {isStaffViewer
              ? 'Staff Recipe Viewer'
              : 'Recipe System'}
          </p>

          <h1>
            {isStaffViewer
              ? 'Recipe Library'
              : 'Recipe Cards'}
          </h1>

          
        </div>

        {!isStaffViewer && (
          <div className="recipes-hero-actions">
          <Link
            href="/myrecipebook/dashboard"
            className="recipes-link recipes-ui-control recipes-ui-control--dashboard"
            onClick={(event) =>
              openAnimatedLink(
                event,
                '/myrecipebook/dashboard',
                'Dashboard',
              )
            }
          >
            Dashboard
          </Link>

          <Link
            href="/myrecipebook/raw-materials"
            className="recipes-link recipes-ui-control"
            onClick={(event) =>
              openAnimatedLink(
                event,
                '/myrecipebook/raw-materials',
                'Raw Materials',
              )
            }
          >
            Raw Materials
          </Link>

          <button
            type="button"
            className="recipes-link recipes-ui-control recipes-ui-control--export"
            onClick={(event) =>
              runAnimatedAction(
                event,
                'Export Current PDF',
                'export',
                () =>
                  exportRecipePdf(
                    draft,
                  ),
                360,
              )
            }
          >
            Export Current PDF
          </button>

          <button
            type="button"
            className="recipes-link recipes-ui-control recipes-ui-control--export"
            onClick={(event) =>
              runAnimatedAction(
                event,
                'Download All Recipes',
                'export',
                exportAllRecipesPdf,
                360,
              )
            }
          >
            Download All Recipes
          </button>

          <button
            type="button"
            className="recipes-primary recipes-ui-control recipes-ui-control--primary"
            onClick={(event) =>
              runAnimatedAction(
                event,
                'New Recipe',
                'action',
                resetForm,
                240,
              )
            }
          >
            New Recipe
          </button>
          </div>
        )}
      </section>

      {!isStaffViewer && userId === MY_RECIPE_BOOK_OWNER_UID && (
        <section className="recipes-table-card">
          <form onSubmit={completeRecipe}>
            <label htmlFor="recipe-command">Recipe command</label>
            <div className="recipes-database-controls">
              <input
                id="recipe-command"
                className="recipes-search"
                value={recipeCommand}
                onChange={(event) => setRecipeCommand(event.target.value)}
                placeholder="COMPLETE RECIPE RC-802962"
                maxLength={100}
                disabled={completionBusy}
                required
              />
              <button
                className="recipes-primary recipes-ui-control"
                type="submit"
                disabled={completionBusy || !recipesLoaded}
              >
                {completionBusy ? 'Completing…' : 'Run command'}
              </button>
            </div>
            <p role="status">{completionStatus}</p>
          </form>
        </section>
      )}

      {!isStaffViewer && (
        <>
        <section className="recipes-stats">
        <article>
          <span>
            Total Recipes
          </span>

          <strong>
            {liveRecipes.length}
          </strong>
        </article>

        <article>
          <span>Active</span>

          <strong>
            {activeRecipes}
          </strong>
        </article>

        <article>
          <span>
            Raw Materials
          </span>

          <strong>
            {activeRawMaterials.length}
          </strong>
        </article>

        <article>
          <span>With Images</span>

          <strong>
            {recipesWithImages}
          </strong>
        </article>
      </section>

      <details className="recipes-form-card mrb-fold" data-mrb-editor="recipes"><summary>Recipe details</summary>
        <div className="recipes-section-head">
          <div>
            <p className="recipes-eyebrow">
              {editingId
                ? 'Edit Recipe'
                : 'Create Recipe'}
            </p>

            <h2>
              {editingId
                ? 'Update Recipe Card'
                : 'New Recipe Card'}
            </h2>
          </div>
        </div>

        <div className="recipe-image-panel">
          <div className="recipe-image-preview">
            {draft.imageDataUrl ? (
              <img
                src={draft.imageDataUrl}
                alt={
                  draft.name ||
                  'Recipe preview'
                }
              />
            ) : (
              <span>
                No image uploaded
              </span>
            )}
          </div>

          <div className="recipe-image-actions">
            <label
              className="recipe-upload-label recipes-ui-control"
              onClick={(event) =>
                triggerClickFeedback(
                  event,
                  'Recipe Image',
                  'action',
                )
              }
            >
              Recipe Image

              <input
                type="file"
                accept="image/*"
                onChange={
                  handleImageUpload
                }
              />
            </label>

            {draft.imageDataUrl && (
              <button
                type="button"
                className="recipes-secondary recipes-ui-control recipes-ui-control--danger"
                onClick={(event) =>
                  runAnimatedAction(
                    event,
                    'Remove Image',
                    'danger',
                    removeRecipeImage,
                    240,
                  )
                }
              >
                Remove Image
              </button>
            )}

            {imageStatus && (
              <p>{imageStatus}</p>
            )}
          </div>
        </div>

        <div className="recipes-form-grid">
          <label>
            Recipe Code

            <input
              value={draft.code}
              onChange={(e) =>
                updateDraft(
                  'code',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Recipe Name

            <input
              value={draft.name}
              onChange={(e) =>
                updateDraft(
                  'name',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Course Category

            <input
              value={
                draft.courseCategory
              }
              onChange={(e) =>
                updateDraft(
                  'courseCategory',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Cuisine

            <input
              value={draft.cuisine}
              onChange={(e) =>
                updateDraft(
                  'cuisine',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Prep Time

            <input
              value={draft.prepTime}
              onChange={(e) =>
                updateDraft(
                  'prepTime',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Cook Time

            <input
              value={draft.cookTime}
              onChange={(e) =>
                updateDraft(
                  'cookTime',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Batch Yield

            <input
              value={draft.batchYield}
              onChange={(e) =>
                updateDraft(
                  'batchYield',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Portion Yield

            <input
              type="number"
              min={0}
              step="any"
              value={
                draft.portionYield
              }
              onChange={(e) =>
                updateDraft(
                  'portionYield',
                  Number(
                    e.target.value,
                  ),
                )
              }
            />
          </label>

          <label>
            Serving Size

            <input
              value={
                draft.servingSize
              }
              onChange={(e) =>
                updateDraft(
                  'servingSize',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Shelf Life

            <input
              value={
                draft.shelfLife
              }
              onChange={(e) =>
                updateDraft(
                  'shelfLife',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Calories

            <input
              value={draft.calories}
              onChange={(e) =>
                updateDraft(
                  'calories',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Allergens

            <input
              value={
                draft.allergens
              }
              onChange={(e) =>
                updateDraft(
                  'allergens',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Plate / Glass

            <input
              value={
                draft.plateGlass
              }
              onChange={(e) =>
                updateDraft(
                  'plateGlass',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Created Date

            <input
              type="date"
              value={
                draft.createdDate
              }
              onChange={(e) =>
                updateDraft(
                  'createdDate',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Created By

            <input
              value={
                draft.createdBy
              }
              onChange={(e) =>
                updateDraft(
                  'createdBy',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Level

            <input
              value={draft.level}
              onChange={(e) =>
                updateDraft(
                  'level',
                  e.target.value,
                )
              }
            />
          </label>

          <label>
            Status

            <select
              value={draft.status}
              onChange={(e) =>
                updateDraft(
                  'status',
                  e.target
                    .value as Recipe['status'],
                )
              }
            >
              <option value="Draft">
                Draft
              </option>

              <option value="Active">
                Active
              </option>

              <option value="Archived">
                Archived
              </option>
            </select>
          </label>

          <label className="recipes-span-2">
            Equipment Needed

            <textarea
              value={
                draft.equipmentNeeded
              }
              onChange={(e) =>
                updateDraft(
                  'equipmentNeeded',
                  e.target.value,
                )
              }
              rows={3}
            />
          </label>

          <label className="recipes-span-2">
            Chef Note

            <textarea
              value={draft.chefNote}
              onChange={(e) =>
                updateDraft(
                  'chefNote',
                  e.target.value,
                )
              }
              rows={3}
            />
          </label>
        </div>
      </details>

      <details className="recipes-form-card mrb-fold" data-mrb-editor="recipes"><summary>Ingredients</summary>
        <div className="recipes-section-head">
          <div>
            <p className="recipes-eyebrow">
              Ingredient Builder
            </p>

            <h2>
              Linked Ingredients
            </h2>
          </div>

          <input
            className="recipes-search"
            value={materialSearch}
            onChange={(e) =>
              setMaterialSearch(
                e.target.value,
              )
            }
            placeholder="Search raw material..."
          />
        </div>

        <div className="material-results">
          {filteredRawMaterials.map(
            (material) => (
              <button
                key={material.id}
                type="button"
                className="recipes-material-card recipes-ui-control"
                onClick={(event) =>
                  runAnimatedAction(
                    event,
                    `Add ${material.name}`,
                    'action',
                    () =>
                      addIngredient(
                        material,
                      ),
                    240,
                  )
                }
              >
                <strong>
                  {material.name}
                </strong>

                <span>
                  {material.code} ·{' '}
                  {material.category} ·{' '}
                  {material.baseUom}
                </span>
              </button>
            ),
          )}

          {filteredRawMaterials.length ===
            0 && (
            <div className="recipes-empty">
              No active raw materials
              found.
            </div>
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
              {draft.ingredients.map(
                (item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>
                        {item.name}
                      </strong>

                      <span>
                        {item.code}
                      </span>
                    </td>

                    <td>
                      {item.category}
                    </td>

                    <td>
                      <input
                        className="recipes-ingredient-number-input"
                        type="number"
                        min={0}
                        step="any"
                        value={
                          item.qtyUsed ===
                          0
                            ? ''
                            : item.qtyUsed
                        }
                        onChange={(e) =>
                          updateIngredientQty(
                            item.id,
                            Number(
                              e.target
                                .value,
                            ),
                          )
                        }
                      />
                    </td>

                    <td>
                      <input
                        className="recipes-ingredient-number-input"
                        type="number"
                        min={0}
                        step="any"
                        value={
                          item.wastePercent ===
                          0
                            ? ''
                            : item.wastePercent
                        }
                        onChange={(e) =>
                          updateIngredientWaste(
                            item.id,
                            Number(
                              e.target
                                .value,
                            ),
                          )
                        }
                      />
                    </td>

                    <td>
                      {effectiveQty(
                        item.qtyUsed,
                        item.wastePercent,
                      ).toLocaleString(
                        'en-PH',
                        {
                          maximumFractionDigits: 3,
                        },
                      )}
                    </td>

                    <td>
                      {item.baseUom}
                    </td>

                    <td>
                      <button
                        type="button"
                        className="recipes-small-btn recipes-ui-control recipes-ui-control--danger"
                        onClick={(event) =>
                          runAnimatedAction(
                            event,
                            `Remove ${item.name}`,
                            'danger',
                            () =>
                              removeIngredient(
                                item.id,
                              ),
                            220,
                          )
                        }
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ),
              )}

              {draft.ingredients.length ===
                0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="recipes-empty"
                  >
                    No ingredients added.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </details>

      <details className="recipes-form-card mrb-fold" data-mrb-editor="recipes"><summary>Procedure</summary>
        <div className="recipes-section-head">
          <div>
            <p className="recipes-eyebrow">
              Method
            </p>

            <h2>Procedure</h2>
          </div>
        </div>

        <div className="recipes-form-grid">
          <label className="recipes-span-2">
            Preparation

            <textarea
              value={
                draft.preparation
              }
              onChange={(e) =>
                updateDraft(
                  'preparation',
                  e.target.value,
                )
              }
              rows={5}
            />
          </label>

          <label className="recipes-span-2">
            Cooking Procedure

            <textarea
              value={
                draft.cookingProcedure
              }
              onChange={(e) =>
                updateDraft(
                  'cookingProcedure',
                  e.target.value,
                )
              }
              rows={5}
            />
          </label>

          <label className="recipes-span-2">
            Plating

            <textarea
              value={draft.plating}
              onChange={(e) =>
                updateDraft(
                  'plating',
                  e.target.value,
                )
              }
              rows={4}
            />
          </label>

          <label className="recipes-span-2">
            Service Notes

            <textarea
              value={
                draft.serviceNotes
              }
              onChange={(e) =>
                updateDraft(
                  'serviceNotes',
                  e.target.value,
                )
              }
              rows={4}
            />
          </label>
        </div>

        <div className="recipes-actions">
          <button
            type="button"
            className="recipes-primary recipes-ui-control recipes-ui-control--primary"
            onClick={(event) =>
              runAnimatedAction(
                event,
                editingId
                  ? 'Save Changes'
                  : 'Save Recipe',
                'save',
                saveRecipe,
                260,
              )
            }
          >
            {editingId
              ? 'Save Changes'
              : 'Save Recipe'}
          </button>

          <button
            type="button"
            className="recipes-secondary recipes-ui-control"
            onClick={(event) =>
              runAnimatedAction(
                event,
                'Clear Form',
                'action',
                resetForm,
                220,
              )
            }
          >
            Clear
          </button>
        </div>
      </details>
        </>
      )}

      <section className="recipes-table-card mrb-library">
        <div className="recipes-section-head">
          <div>
            <p className="recipes-eyebrow">
              Recipe Database
            </p>

            <h2>Saved Recipes</h2>
          </div>

          <div className="recipes-database-controls">
            {isRecipeDatabaseOpen && (
              <input
                className="recipes-search"
                value={recipeSearch}
                onChange={(e) =>
                  setRecipeSearch(
                    e.target.value,
                  )
                }
                placeholder="Search recipe, course, cuisine, ingredient..."
              />
            )}

            <button
              type="button"
              className="recipes-secondary recipes-ui-control"
              onClick={() =>
                setIsRecipeDatabaseOpen(
                  (prev) => !prev,
                )
              }
              aria-expanded={
                isRecipeDatabaseOpen
              }
            >
              {isRecipeDatabaseOpen
                ? 'Collapse'
                : 'Expand'}
            </button>
          </div>
        </div>

        {isRecipeDatabaseOpen && (
          <>
            <div className="recipes-table-wrap mrb-card-table">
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
                  {paginatedRecipes.map(
                    (recipe) => (
                      <tr key={recipe.id}>
                        <td>
                          <button type="button" className="mrb-cover" onClick={() => viewRecipe(recipe)} aria-label={`View ${recipe.name}`}>{recipe.imageDataUrl ? <img src={recipe.imageDataUrl} alt="" loading="lazy" /> : <span>Recipe</span>}</button>
                          <strong>
                            {recipe.name}
                          </strong>

                          <span>
                            {recipe.code}
                          </span>
                        </td>

                        <td>
                          {
                            recipe.courseCategory
                          }
                        </td>

                        <td>
                          <em
                            className={`status-${recipe.status.toLowerCase()}`}
                          >
                            {
                              recipe.status
                            }
                          </em>
                        </td>

                        <td>
                          {
                            recipe
                              .ingredients
                              .length
                          }
                        </td>

                        <td>
                          {recipe.imageDataUrl
                            ? 'Uploaded'
                            : '—'}
                        </td>

                        <td>
                          {new Date(
                            recipe.updatedAt,
                          ).toLocaleDateString(
                            'en-PH',
                          )}
                        </td>

                        <td>
                          <div className="recipes-row-actions">
                            <button
                              type="button"
                              className="recipes-ui-control"
                              onClick={(
                                event,
                              ) =>
                                runAnimatedAction(
                                  event,
                                  `View ${recipe.name}`,
                                  'action',
                                  () =>
                                    viewRecipe(
                                      recipe,
                                    ),
                                  220,
                                )
                              }
                            >
                              View
                            </button>

                            {!isStaffViewer && (
                              <>
                            <button
                              type="button"
                              className="recipes-ui-control recipes-ui-control--export"
                              onClick={(
                                event,
                              ) =>
                                runAnimatedAction(
                                  event,
                                  `PDF ${recipe.name}`,
                                  'export',
                                  () =>
                                    exportRecipePdf(
                                      recipe,
                                    ),
                                  320,
                                )
                              }
                            >
                              PDF
                            </button>

                            <button
                              type="button"
                              className="recipes-ui-control"
                              onClick={(
                                event,
                              ) =>
                                runAnimatedAction(
                                  event,
                                  `Edit ${recipe.name}`,
                                  'action',
                                  () =>
                                    requestProtectedAction(
                                      'edit',
                                      recipe,
                                    ),
                                  220,
                                )
                              }
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="recipes-ui-control"
                              onClick={(
                                event,
                              ) =>
                                runAnimatedAction(
                                  event,
                                  `Duplicate ${recipe.name}`,
                                  'action',
                                  () =>
                                    requestProtectedAction(
                                      'duplicate',
                                      recipe,
                                    ),
                                  220,
                                )
                              }
                            >
                              Duplicate
                            </button>

                            <button
                              type="button"
                              className="recipes-ui-control recipes-ui-control--danger"
                              onClick={(
                                event,
                              ) =>
                                runAnimatedAction(
                                  event,
                                  `Delete ${recipe.name}`,
                                  'danger',
                                  () =>
                                    requestProtectedAction(
                                      'delete',
                                      recipe,
                                    ),
                                  220,
                                )
                              }
                            >
                              Delete
                            </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ),
                  )}

                  {filteredRecipes.length ===
                    0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="recipes-empty"
                      >
                        No recipes found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {filteredRecipes.length >
              0 && (
              <div className="recipes-pagination">
                <span>
                  Showing{' '}
                  {(recipePage - 1) *
                    RECIPE_PAGE_SIZE +
                    1}
                  –
                  {Math.min(
                    recipePage *
                      RECIPE_PAGE_SIZE,
                    filteredRecipes.length,
                  )}{' '}
                  of{' '}
                  {
                    filteredRecipes.length
                  }
                </span>

                <div className="recipes-pagination__actions">
                  <button
                    type="button"
                    className="recipes-secondary recipes-ui-control"
                    onClick={() =>
                      setRecipePage(
                        (prev) =>
                          Math.max(
                            1,
                            prev - 1,
                          ),
                      )
                    }
                    disabled={
                      recipePage === 1
                    }
                  >
                    Previous
                  </button>

                  <strong>
                    Page {recipePage} of{' '}
                    {totalRecipePages}
                  </strong>

                  <button
                    type="button"
                    className="recipes-secondary recipes-ui-control"
                    onClick={() =>
                      setRecipePage(
                        (prev) =>
                          Math.min(
                            totalRecipePages,
                            prev + 1,
                          ),
                      )
                    }
                    disabled={
                      recipePage ===
                      totalRecipePages
                    }
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {renderRecipeView()}
      {!isStaffViewer && renderProtectedActionDialog()}
      {renderActionFeedback()}

      <style jsx global>{`
        .recipes-page {
          width: min(
            1320px,
            calc(100% - 32px)
          );
          margin: 0 auto;
          padding: 112px 0 64px;
          color: #171d1f;
        }

        .recipes-hero,
        .recipes-form-card,
        .recipes-table-card,
        .recipes-stats article {
          border: 1px solid
            rgba(214, 161, 58, 0.18);
          background: rgba(
            255,
            255,
            255,
            0.78
          );
          box-shadow: 0 22px 70px
            rgba(11, 15, 16, 0.1);
          backdrop-filter: blur(16px);
        }

        .recipes-hero {
          display: flex;
          justify-content: space-between;
          gap: 20px;
          align-items: flex-end;
          margin-bottom: 18px;
          padding: clamp(
            28px,
            5vw,
            56px
          );
          border-radius: 34px;
          background:
            radial-gradient(
              circle at 14% 12%,
              rgba(
                240,
                185,
                74,
                0.18
              ),
              transparent 34%
            ),
            radial-gradient(
              circle at 84% 24%,
              rgba(
                255,
                200,
                90,
                0.14
              ),
              transparent 30%
            ),
            rgba(
              255,
              255,
              255,
              0.78
            );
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
          font-size: clamp(
            48px,
            8vw,
            112px
          );
          line-height: 0.86;
        }

        .recipes-hero p:not(
            .recipes-eyebrow
          ) {
          max-width: 660px;
          margin: 18px 0 0;
          color: rgba(
            23,
            29,
            31,
            0.68
          );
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
          border: 1px solid
            rgba(214, 161, 58, 0.22);
          cursor: pointer;
          text-decoration: none;
          font-size: 13px;
          font-weight: 900;
        }

        .recipes-primary {
          color: #171d1f;
          background: linear-gradient(
            135deg,
            #f0b94a,
            #d6a13a
          );
          box-shadow: 0 12px 34px
            rgba(
              214,
              161,
              58,
              0.22
            );
        }

        .recipes-secondary,
        .recipes-link,
        .recipes-row-actions button,
        .recipes-small-btn {
          color: #171d1f;
          background: rgba(
            255,
            255,
            255,
            0.78
          );
        }

        .recipes-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .recipes-ui-control {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          transform: translate3d(
            0,
            0,
            0
          );
          transform-origin: center;
          transition:
            transform 220ms
              cubic-bezier(
                0.22,
                1,
                0.36,
                1
              ),
            box-shadow 220ms
              cubic-bezier(
                0.22,
                1,
                0.36,
                1
              ),
            border-color 220ms ease,
            filter 220ms ease,
            background 220ms ease;
        }

        .recipes-ui-control::before {
          content: '';
          position: absolute;
          inset: -70% auto -70% -85%;
          z-index: 1;
          width: 65%;
          background: linear-gradient(
            115deg,
            transparent,
            rgba(
              255,
              255,
              255,
              0.62
            ),
            transparent
          );
          transform: translateX(0)
            rotate(12deg);
          opacity: 0;
          pointer-events: none;
        }

        .recipes-ui-control::after {
          content: '';
          position: absolute;
          inset: 0;
          z-index: 0;
          opacity: 0;
          background:
            radial-gradient(
              circle at 20% 0%,
              rgba(
                240,
                185,
                74,
                0.22
              ),
              transparent 42%
            ),
            radial-gradient(
              circle at 90% 15%,
              rgba(
                255,
                255,
                255,
                0.42
              ),
              transparent 34%
            );
          transition: opacity 220ms
            ease;
          pointer-events: none;
        }

        .recipes-ui-control:hover {
          transform: translateY(-7px)
            scale(1.03);
          border-color: rgba(
            214,
            161,
            58,
            0.48
          );
          filter: saturate(1.12);
          box-shadow:
            0 26px 70px
              rgba(
                11,
                15,
                16,
                0.15
              ),
            0 12px 34px
              rgba(
                214,
                161,
                58,
                0.24
              );
        }

        .recipes-ui-control:hover::before {
          opacity: 1;
          animation: recipesPremiumSweep
            760ms ease forwards;
        }

        .recipes-ui-control:hover::after {
          opacity: 1;
        }

        .recipes-ui-control:active {
          transform: scale(0.95);
        }

        .recipes-ui-control
          > * {
          position: relative;
          z-index: 2;
        }

        .recipes-ui-control--primary:hover {
          box-shadow:
            0 28px 76px
              rgba(
                11,
                15,
                16,
                0.16
              ),
            0 14px 40px
              rgba(
                214,
                161,
                58,
                0.36
              );
        }

        .recipes-ui-control--danger:hover {
          border-color: rgba(
            180,
            35,
            24,
            0.32
          );
          box-shadow:
            0 24px 64px
              rgba(
                11,
                15,
                16,
                0.12
              ),
            0 10px 28px
              rgba(
                180,
                35,
                24,
                0.14
              );
        }

        .recipes-stats {
          display: grid;
          grid-template-columns: repeat(
            4,
            minmax(0, 1fr)
          );
          gap: 14px;
          margin-bottom: 18px;
        }

        .recipes-stats article {
          padding: 18px;
          border-radius: 22px;
          transition:
            transform 220ms
              cubic-bezier(
                0.22,
                1,
                0.36,
                1
              ),
            box-shadow 220ms ease,
            border-color 220ms ease;
        }

        .recipes-stats article:hover {
          transform: translateY(-5px);
          border-color: rgba(
            214,
            161,
            58,
            0.34
          );
          box-shadow:
            0 26px 76px
              rgba(
                11,
                15,
                16,
                0.13
              ),
            0 10px 26px
              rgba(
                214,
                161,
                58,
                0.15
              );
        }

        .recipes-stats span {
          display: block;
          margin-bottom: 8px;
          color: rgba(
            23,
            29,
            31,
            0.62
          );
          font-size: 12px;
          font-weight: 850;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .recipes-stats strong {
          display: block;
          color: #171d1f;
          font-size: clamp(
            22px,
            2.5vw,
            34px
          );
          line-height: 1;
          font-weight: 950;
          letter-spacing: -0.05em;
        }

        .recipes-form-card,
        .recipes-table-card {
          padding: clamp(
            18px,
            3vw,
            30px
          );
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
          font-size: clamp(
            32px,
            4vw,
            62px
          );
          line-height: 0.94;
        }

        .recipes-form-grid {
          display: grid;
          grid-template-columns: repeat(
            4,
            minmax(0, 1fr)
          );
          gap: 14px;
        }

        .recipe-image-panel {
          display: grid;
          grid-template-columns:
            minmax(260px, 0.8fr)
            minmax(0, 1.2fr);
          gap: 18px;
          align-items: center;
          margin-bottom: 18px;
        }

        .recipe-image-preview {
          width: 100%;
          aspect-ratio: 1200 / 630;
          display: grid;
          place-items: center;
          overflow: hidden;
          border-radius: 24px;
          border: 1px solid
            rgba(
              214,
              161,
              58,
              0.18
            );
          background: rgba(
            255,
            255,
            255,
            0.62
          );
          transition:
            transform 220ms ease,
            box-shadow 220ms ease,
            border-color 220ms ease;
        }

        .recipe-image-preview:hover {
          transform: translateY(-4px);
          border-color: rgba(
            214,
            161,
            58,
            0.34
          );
          box-shadow: 0 22px 58px
            rgba(
              11,
              15,
              16,
              0.12
            );
        }

        .recipe-image-preview img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .recipe-image-preview span {
          color: rgba(
            23,
            29,
            31,
            0.56
          );
          font-weight: 800;
        }

        .recipe-image-actions {
          display: grid;
          gap: 12px;
        }

        .recipe-image-actions p {
          margin: 0;
          color: rgba(
            23,
            29,
            31,
            0.62
          );
          font-size: 13px;
          font-weight: 700;
        }

        label,
        .recipe-upload-label {
          display: grid;
          gap: 8px;
          color: rgba(
            23,
            29,
            31,
            0.68
          );
          font-size: 12px;
          font-weight: 850;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }

        .recipe-upload-label {
          min-height: 54px;
          align-items: center;
          justify-content: center;
          padding: 12px 16px;
          border-radius: 18px;
          border: 1px solid
            rgba(
              214,
              161,
              58,
              0.22
            );
          background: rgba(
            255,
            255,
            255,
            0.78
          );
          cursor: pointer;
        }

        input,
        select,
        textarea {
          width: 100%;
          border: 1px solid
            rgba(
              23,
              29,
              31,
              0.14
            );
          border-radius: 14px;
          padding: 12px;
          color: #171d1f;
          background: rgba(
            255,
            255,
            255,
            0.86
          );
          font-size: 14px;
          outline: none;
          transition:
            border-color 180ms ease,
            box-shadow 180ms ease,
            transform 180ms ease,
            background 180ms ease;
        }

        textarea {
          resize: vertical;
        }

        .recipes-ingredient-number-input {
          appearance: textfield;
          -moz-appearance: textfield;
        }

        .recipes-ingredient-number-input::-webkit-outer-spin-button,
        .recipes-ingredient-number-input::-webkit-inner-spin-button {
          margin: 0;
          -webkit-appearance: none;
        }

        input:focus,
        select:focus,
        textarea:focus {
          border-color: rgba(
            214,
            161,
            58,
            0.55
          );
          box-shadow: 0 0 0 4px
            rgba(
              214,
              161,
              58,
              0.12
            );
          background: rgba(
            255,
            255,
            255,
            0.96
          );
          transform: translateY(-1px);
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

        .recipes-database-controls {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 10px;
          flex-wrap: wrap;
        }

        .recipes-pagination {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px solid
            rgba(
              214,
              161,
              58,
              0.16
            );
          color: rgba(
            23,
            29,
            31,
            0.62
          );
          font-size: 12px;
          font-weight: 800;
        }

        .recipes-pagination__actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 10px;
          flex-wrap: wrap;
        }

        .recipes-pagination__actions
          strong {
          min-width: 94px;
          text-align: center;
          color: #171d1f;
          font-size: 12px;
          font-weight: 900;
        }

        .recipes-pagination
          button:disabled {
          opacity: 0.45;
          cursor: not-allowed;
          transform: none;
          box-shadow: none;
        }

        .material-results {
          display: grid;
          grid-template-columns: repeat(
            3,
            minmax(0, 1fr)
          );
          gap: 10px;
          margin-bottom: 18px;
        }

        .material-results button {
          padding: 14px;
          border-radius: 18px;
          border: 1px solid
            rgba(
              214,
              161,
              58,
              0.14
            );
          background: rgba(
            255,
            255,
            255,
            0.72
          );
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
          color: rgba(
            23,
            29,
            31,
            0.58
          );
          font-size: 12px;
          line-height: 1.4;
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
          color: rgba(
            23,
            29,
            31,
            0.56
          );
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.08em;
          text-align: left;
          text-transform: uppercase;
        }

        td {
          padding: 14px 12px;
          background: rgba(
            255,
            255,
            255,
            0.72
          );
          border-top: 1px solid
            rgba(
              214,
              161,
              58,
              0.12
            );
          border-bottom: 1px solid
            rgba(
              214,
              161,
              58,
              0.12
            );
          color: rgba(
            23,
            29,
            31,
            0.76
          );
          font-size: 13.5px;
          font-weight: 650;
          vertical-align: top;
        }

        td:first-child {
          border-left: 1px solid
            rgba(
              214,
              161,
              58,
              0.12
            );
          border-radius:
            18px 0 0 18px;
        }

        td:last-child {
          border-right: 1px solid
            rgba(
              214,
              161,
              58,
              0.12
            );
          border-radius:
            0 18px 18px 0;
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
          color: rgba(
            23,
            29,
            31,
            0.52
          );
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
          background: rgba(
            34,
            197,
            94,
            0.12
          );
        }

        .status-draft {
          color: #713f12;
          background: rgba(
            245,
            158,
            11,
            0.14
          );
        }

        .status-archived {
          color: #7f1d1d;
          background: rgba(
            239,
            68,
            68,
            0.12
          );
        }

        .recipes-empty {
          padding: 18px;
          border-radius: 18px;
          text-align: center;
          color: rgba(
            23,
            29,
            31,
            0.58
          );
          background: rgba(
            255,
            255,
            255,
            0.72
          );
          font-weight: 700;
        }

        .recipes-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 2147483644;
          display: grid;
          place-items: center;
          padding: 24px;
          background: rgba(
            10,
            13,
            14,
            0.54
          );
          backdrop-filter: blur(12px);
          animation: recipesModalFadeIn
            180ms ease both;
        }

        .recipes-view-modal,
        .recipes-guard-modal {
          width: min(
            980px,
            calc(100vw - 48px)
          );
          max-height: calc(
            100vh - 48px
          );
          overflow-y: auto;
          border-radius: 30px;
          border: 1px solid
            rgba(214, 161, 58, 0.28);
          background:
            radial-gradient(
              circle at 12% 0%,
              rgba(
                240,
                185,
                74,
                0.15
              ),
              transparent 34%
            ),
            rgba(
              255,
              255,
              255,
              0.98
            );
          box-shadow: 0 36px 110px
            rgba(0, 0, 0, 0.3);
          animation: recipesModalEnter
            240ms
            cubic-bezier(
              0.22,
              1,
              0.36,
              1
            )
            both;
        }

        .recipes-view-modal {
          padding: clamp(
            20px,
            3vw,
            34px
          );
        }

        .recipes-modal-head {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 18px;
          margin-bottom: 20px;
        }

        .recipes-modal-head h2,
        .recipes-guard-modal h2 {
          margin: 0;
          color: #171d1f;
          font-size: clamp(
            30px,
            4vw,
            54px
          );
          line-height: 0.96;
          letter-spacing: -0.06em;
        }

        .recipes-modal-subtitle {
          margin: 10px 0 0;
          color: rgba(
            23,
            29,
            31,
            0.6
          );
          font-size: 13px;
          font-weight: 800;
        }

        .recipes-modal-close {
          flex: 0 0 auto;
          min-height: 42px;
          padding: 0 16px;
          border-radius: 999px;
          border: 1px solid
            rgba(214, 161, 58, 0.22);
          color: #171d1f;
          background: rgba(
            255,
            255,
            255,
            0.86
          );
          cursor: pointer;
          font-size: 13px;
          font-weight: 900;
        }

        .recipes-view-image {
          width: 100%;
          aspect-ratio: 1200 / 630;
          overflow: hidden;
          margin-bottom: 18px;
          border-radius: 22px;
          border: 1px solid
            rgba(214, 161, 58, 0.18);
          background: #f5f1e8;
        }

        .recipes-view-image img {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
        }

        .recipes-view-grid {
          display: grid;
          grid-template-columns: repeat(
            3,
            minmax(0, 1fr)
          );
          gap: 10px;
          margin-bottom: 18px;
        }

        .recipes-view-grid > div {
          min-height: 84px;
          padding: 14px;
          border-radius: 16px;
          border: 1px solid
            rgba(214, 161, 58, 0.14);
          background: rgba(
            255,
            255,
            255,
            0.82
          );
        }

        .recipes-view-grid span {
          display: block;
          margin-bottom: 7px;
          color: rgba(
            23,
            29,
            31,
            0.5
          );
          font-size: 10px;
          font-weight: 950;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .recipes-view-grid strong {
          color: #171d1f;
          font-size: 14px;
          line-height: 1.45;
          font-weight: 900;
        }

        .recipes-view-section {
          margin-top: 14px;
          padding: 16px;
          border-radius: 18px;
          border: 1px solid
            rgba(214, 161, 58, 0.14);
          background: rgba(
            255,
            255,
            255,
            0.78
          );
        }

        .recipes-view-section h3 {
          margin: 0 0 10px;
          color: #171d1f;
          font-size: 17px;
          font-weight: 950;
          letter-spacing: -0.03em;
        }

        .recipes-view-section p {
          margin: 0;
          color: rgba(
            23,
            29,
            31,
            0.72
          );
          white-space: pre-wrap;
          font-size: 13px;
          line-height: 1.65;
          font-weight: 650;
        }

        .recipes-view-table-wrap {
          overflow-x: auto;
        }

        .recipes-view-table {
          min-width: 720px;
          margin: 0;
        }

        .recipes-view-table td,
        .recipes-view-table th {
          font-size: 12px;
        }

        .recipes-guard-modal {
          width: min(
            440px,
            calc(100vw - 48px)
          );
          padding: clamp(
            24px,
            4vw,
            34px
          );
          text-align: center;
          overflow: hidden;
        }

        .recipes-guard-lock {
          width: 64px;
          height: 64px;
          position: relative;
          display: grid;
          place-items: end center;
          margin: 0 auto 18px;
        }

        .recipes-guard-lock::before {
          content: '';
          position: absolute;
          top: 2px;
          left: 50%;
          width: 34px;
          height: 30px;
          border: 6px solid #d6a13a;
          border-bottom: 0;
          border-radius: 20px 20px 0 0;
          transform: translateX(-50%);
        }

        .recipes-guard-lock span {
          width: 52px;
          height: 40px;
          position: relative;
          display: block;
          border-radius: 14px;
          background: linear-gradient(
            135deg,
            #f0b94a,
            #d6a13a
          );
          box-shadow: 0 14px 30px
            rgba(214, 161, 58, 0.28);
        }

        .recipes-guard-lock span::before {
          content: '';
          position: absolute;
          left: 50%;
          top: 10px;
          width: 8px;
          height: 16px;
          border-radius: 999px;
          background: rgba(
            23,
            29,
            31,
            0.78
          );
          transform: translateX(-50%);
        }

        .recipes-guard-copy {
          margin: 14px auto 18px;
          color: rgba(
            23,
            29,
            31,
            0.66
          );
          font-size: 13px;
          line-height: 1.6;
          font-weight: 700;
        }

        .recipes-guard-copy strong {
          color: #171d1f;
          font-weight: 950;
        }

        .recipes-guard-input {
          width: 100%;
          min-height: 52px;
          padding: 0 16px;
          border-radius: 16px;
          border: 1px solid
            rgba(214, 161, 58, 0.3);
          background: rgba(
            255,
            255,
            255,
            0.94
          );
          color: #171d1f;
          font-size: 15px;
          font-weight: 800;
          text-align: center;
          outline: none;
        }

        .recipes-guard-input:focus {
          border-color: rgba(
            214,
            161,
            58,
            0.72
          );
          box-shadow: 0 0 0 4px
            rgba(214, 161, 58, 0.12);
        }

        .recipes-guard-input[aria-invalid='true'] {
          border-color: rgba(
            180,
            35,
            24,
            0.55
          );
          box-shadow: 0 0 0 4px
            rgba(180, 35, 24, 0.08);
        }

        .recipes-guard-error {
          margin: 10px 0 0;
          color: #b42318;
          font-size: 12px;
          line-height: 1.45;
          font-weight: 850;
        }

        .recipes-guard-actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-top: 18px;
        }

        .recipes-guard-actions button {
          min-height: 46px;
          padding: 0 16px;
          border-radius: 999px;
          border: 1px solid
            rgba(214, 161, 58, 0.22);
          cursor: pointer;
          font-size: 13px;
          font-weight: 900;
        }

        .recipes-guard-actions button:disabled {
          cursor: wait;
          opacity: 0.62;
        }

        @keyframes recipesModalFadeIn {
          from {
            opacity: 0;
          }

          to {
            opacity: 1;
          }
        }

        @keyframes recipesModalEnter {
          from {
            opacity: 0;
            transform: translateY(16px)
              scale(0.97);
          }

          to {
            opacity: 1;
            transform: translateY(0)
              scale(1);
          }
        }

        .recipes-action-toast {
          position: fixed;
          right: 24px;
          bottom: 24px;
          z-index: 2147483647;
          min-width: min(
            360px,
            calc(100vw - 48px)
          );
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 16px 18px;
          border-radius: 22px;
          border: 1px solid
            rgba(
              214,
              161,
              58,
              0.32
            );
          color: #171d1f;
          background:
            radial-gradient(
              circle at 16% 0%,
              rgba(
                240,
                185,
                74,
                0.26
              ),
              transparent 42%
            ),
            rgba(
              255,
              255,
              255,
              0.94
            );
          box-shadow:
            0 28px 90px
              rgba(
                11,
                15,
                16,
                0.22
              ),
            0 0 0 8px
              rgba(
                214,
                161,
                58,
                0.08
              );
          backdrop-filter: blur(18px);
          animation:
            recipesToastGrandEntrance
            420ms
            cubic-bezier(
              0.22,
              1,
              0.36,
              1
            )
            both;
        }

        .recipes-action-toast--danger {
          border-color: rgba(
            180,
            35,
            24,
            0.24
          );
          box-shadow:
            0 28px 90px
              rgba(
                11,
                15,
                16,
                0.22
              ),
            0 0 0 8px
              rgba(
                180,
                35,
                24,
                0.06
              );
        }

        .recipes-action-toast__icon {
          width: 48px;
          height: 48px;
          display: grid;
          place-items: center;
          flex: 0 0 48px;
          border-radius: 18px;
          color: #171d1f;
          background: linear-gradient(
            135deg,
            #f0b94a,
            #d6a13a
          );
          box-shadow:
            0 14px 30px
              rgba(
                214,
                161,
                58,
                0.34
              ),
            inset 0 1px 0
              rgba(
                255,
                255,
                255,
                0.62
              );
          font-size: 15px;
          font-weight: 950;
          animation: recipesToastIconPop
            780ms ease both;
        }

        .recipes-action-toast__copy
          strong {
          display: block;
          color: #171d1f;
          font-size: 14px;
          font-weight: 950;
        }

        .recipes-action-toast__copy p {
          margin: 4px 0 0;
          color: rgba(
            23,
            29,
            31,
            0.62
          );
          font-size: 12px;
          font-weight: 750;
        }

        .recipes-action-toast__fireworks {
          position: absolute;
          inset:
            50% auto auto 50%;
          pointer-events: none;
        }

        .recipes-action-toast__fireworks
          span {
          --angle: calc(
            var(--i) * 20deg
          );
          position: absolute;
          left: 0;
          top: 0;
          width: 7px;
          height: 7px;
          border-radius: 999px;
          background: linear-gradient(
            135deg,
            #f0b94a,
            #fff4c2
          );
          box-shadow: 0 0 18px
            rgba(
              255,
              200,
              90,
              0.9
            );
          transform: rotate(
              var(--angle)
            )
            translateX(0);
          animation:
            recipesToastFirework
            900ms ease-out both;
        }

        .recipes-click-fireworks {
          position: fixed;
          left: var(--burst-x);
          top: var(--burst-y);
          z-index: 2147483646;
          width: 1px;
          height: 1px;
          pointer-events: none;
        }

        .recipes-click-fireworks
          span {
          --angle: calc(
            var(--i) * 20deg
          );
          position: absolute;
          left: 0;
          top: 0;
          width: 8px;
          height: 8px;
          border-radius: 999px;
          background: linear-gradient(
            135deg,
            #f0b94a,
            #fff4c2
          );
          box-shadow:
            0 0 18px
              rgba(
                255,
                200,
                90,
                0.95
              ),
            0 0 34px
              rgba(
                214,
                161,
                58,
                0.5
              );
          transform: rotate(
              var(--angle)
            )
            translateX(0);
          animation:
            recipesClickFirework
            880ms ease-out both;
        }

        @keyframes recipesPremiumSweep {
          from {
            transform: translateX(0)
              rotate(12deg);
          }

          to {
            transform: translateX(
                440%
              )
              rotate(12deg);
          }
        }

        @keyframes recipesToastGrandEntrance {
          from {
            opacity: 0;
            transform: translateY(
                24px
              )
              scale(0.92);
          }

          to {
            opacity: 1;
            transform: translateY(0)
              scale(1);
          }
        }

        @keyframes recipesToastIconPop {
          0% {
            transform: scale(0.72)
              rotate(-12deg);
          }

          55% {
            transform: scale(1.18)
              rotate(8deg);
          }

          100% {
            transform: scale(1)
              rotate(0deg);
          }
        }

        @keyframes recipesToastFirework {
          0% {
            opacity: 1;
            transform: rotate(
                var(--angle)
              )
              translateX(0)
              scale(1);
          }

          100% {
            opacity: 0;
            transform: rotate(
                var(--angle)
              )
              translateX(118px)
              scale(0.15);
          }
        }

        @keyframes recipesClickFirework {
          0% {
            opacity: 1;
            transform: rotate(
                var(--angle)
              )
              translateX(0)
              scale(1);
          }

          62% {
            opacity: 1;
          }

          100% {
            opacity: 0;
            transform: rotate(
                var(--angle)
              )
              translateX(96px)
              scale(0.12);
          }
        }

        @media (max-width: 1040px) {
          .recipes-stats,
          .recipes-form-grid,
          .material-results {
            grid-template-columns: repeat(
              2,
              minmax(0, 1fr)
            );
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
            width: min(
              100% - 24px,
              1320px
            );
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

          .recipes-database-controls,
          .recipes-pagination {
            display: grid;
            align-items: stretch;
          }

          .recipes-pagination__actions {
            justify-content: flex-start;
          }

          .recipes-search {
            max-width: none;
          }

          .recipes-modal-backdrop {
            padding: 12px;
          }

          .recipes-view-modal,
          .recipes-guard-modal {
            width: calc(100vw - 24px);
            max-height: calc(100vh - 24px);
            border-radius: 24px;
          }

          .recipes-modal-head {
            display: grid;
          }

          .recipes-modal-close {
            width: 100%;
          }

          .recipes-view-grid {
            grid-template-columns: 1fr;
          }

          .recipes-guard-actions {
            grid-template-columns: 1fr;
          }

          .recipes-action-toast {
            right: 14px;
            bottom: 14px;
            min-width: calc(
              100vw - 28px
            );
          }
        }
      `}</style>
    </main>
  );
}
