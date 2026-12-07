"use client";

import Link from "next/link";
import type { CSSProperties, MouseEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "../../../lib/myrecipebook-auth";

import { auth } from "../../../lib/myrecipebook-auth";
import {
  saveCostingRecord,
  subscribeCostingRecords,
  subscribeRawMaterials,
  subscribeRecipes,
} from "../../../lib/myrecipebook-data";

type BaseUom = "gm" | "ml" | "pc";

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
  status: "Active" | "Inactive";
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
  unitCost?: number;
  qtyUsed: number;
  wastePercent?: number;
  lineCost?: number;
};

type Recipe = {
  id: string;
  code: string;
  name: string;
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
  status: "Draft" | "Active" | "Archived";
  ingredients: RecipeIngredient[];
  preparation: string;
  cookingProcedure: string;
  plating: string;
  serviceNotes: string;
  updatedAt: number;
};

type CostingRecord = {
  recipeId: string;
  markupPercent: number;
  manualSellingPrice: number;
  updatedAt: number;
};

type ActionToastVariant = "navigation" | "export" | "action";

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
  "forza.system101@gmail.com";

function isStaffRecipeViewerEmail(
  email: string | null | undefined,
) {
  return (
    email?.trim().toLowerCase() ===
    STAFF_RECIPE_VIEWER_EMAIL
  );
}

function money(value: number) {
  return `MKD ${value.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function percent(value: number) {
  return `${value.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

function safeNumber(value: unknown) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return parsed;
}

function escapeHtml(input: string) {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getMaterial(
  ingredient: RecipeIngredient,
  materials: RawMaterial[],
) {
  return (
    materials.find(
      (material) =>
        material.id === ingredient.rawMaterialId,
    ) || null
  );
}

function getLiveUnitCost(
  ingredient: RecipeIngredient,
  materials: RawMaterial[],
) {
  const material = getMaterial(ingredient, materials);

  return safeNumber(
    material?.unitCost ??
      ingredient.unitCost ??
      0,
  );
}

function getLiveBaseUom(
  ingredient: RecipeIngredient,
  materials: RawMaterial[],
) {
  const material = getMaterial(ingredient, materials);

  return material?.baseUom ?? ingredient.baseUom;
}

function getEffectiveQty(
  ingredient: RecipeIngredient,
) {
  const qtyUsed = safeNumber(ingredient.qtyUsed);
  const wastePercent = safeNumber(
    ingredient.wastePercent ?? 0,
  );

  return qtyUsed + qtyUsed * (wastePercent / 100);
}

function getIngredientLineCost(
  ingredient: RecipeIngredient,
  materials: RawMaterial[],
) {
  return (
    getEffectiveQty(ingredient) *
    getLiveUnitCost(ingredient, materials)
  );
}

function recipeTotalCost(
  recipe: Recipe,
  materials: RawMaterial[],
) {
  return recipe.ingredients.reduce(
    (sum, item) =>
      sum +
      getIngredientLineCost(item, materials),
    0,
  );
}

function recipeCostPerPortion(
  recipe: Recipe,
  materials: RawMaterial[],
) {
  const portions = Number(recipe.portionYield) || 1;

  return (
    recipeTotalCost(recipe, materials) /
    portions
  );
}

export default function RecipeCostingPage() {
  const [rawMaterials, setRawMaterials] =
    useState<RawMaterial[]>([]);
  const [recipes, setRecipes] =
    useState<Recipe[]>([]);
  const [costingRecords, setCostingRecords] =
    useState<CostingRecord[]>([]);

  const [userId, setUserId] =
    useState<string | null>(null);
  const [authReady, setAuthReady] =
    useState(false);
  const [materialsLoaded, setMaterialsLoaded] =
    useState(false);
  const [recipesLoaded, setRecipesLoaded] =
    useState(false);
  const [costingLoaded, setCostingLoaded] =
    useState(false);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] =
    useState<"All" | Recipe["status"]>("All");

  const [actionToast, setActionToast] =
    useState<ActionToast | null>(null);

  const [clickBurst, setClickBurst] =
    useState<ClickBurst | null>(null);

  const toastTimerRef =
    useRef<number | null>(null);
  const burstTimerRef =
    useRef<number | null>(null);
  const actionTimerRef =
    useRef<number | null>(null);

  const router = useRouter();

  useEffect(() => {
    let unsubscribeMaterials:
      | (() => void)
      | null = null;

    let unsubscribeRecipes:
      | (() => void)
      | null = null;

    let unsubscribeCosting:
      | (() => void)
      | null = null;

    let active = true;

    const unsubscribeAuth =
      onAuthStateChanged(auth, (user) => {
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

        setAuthReady(true);

        setMaterialsLoaded(false);
        setRecipesLoaded(false);
        setCostingLoaded(false);

        setSearch("");
        setStatusFilter("All");

        if (!user) {
          setUserId(null);
          router.replace("/myrecipebook");
          return;
        }

        if (isStaffRecipeViewerEmail(user.email)) {
          setUserId(null);
          router.replace("/myrecipebook/recipes");
          return;
        }

        const authenticatedUid = user.uid;

        setUserId(authenticatedUid);

        void (async () => {
          try {
            if (
              !active ||
              auth.currentUser?.uid !==
                authenticatedUid
            ) {
              return;
            }

            unsubscribeMaterials =
              subscribeRawMaterials<RawMaterial>(
                authenticatedUid,
                (items) => {
                  if (
                    !active ||
                    auth.currentUser?.uid !==
                      authenticatedUid
                  ) {
                    return;
                  }

                  const sortedItems = [
                    ...items,
                  ].sort(
                    (a, b) =>
                      (Number(b.updatedAt) ||
                        0) -
                      (Number(a.updatedAt) ||
                        0),
                  );

                  setRawMaterials(
                    sortedItems,
                  );
                  setMaterialsLoaded(true);
                },
                (error) => {
                  console.error(
                    "Recipe Costing Raw Materials realtime subscription failed:",
                    error,
                  );

                  if (
                    active &&
                    auth.currentUser?.uid ===
                      authenticatedUid
                  ) {
                    alert(
                      "Unable to load your Raw Materials from the database. Please check your connection and database permissions.",
                    );
                  }
                },
              );

            unsubscribeRecipes =
              subscribeRecipes<Recipe>(
                authenticatedUid,
                (items) => {
                  if (
                    !active ||
                    auth.currentUser?.uid !==
                      authenticatedUid
                  ) {
                    return;
                  }

                  const sortedItems = [
                    ...items,
                  ].sort(
                    (a, b) =>
                      (Number(b.updatedAt) ||
                        0) -
                      (Number(a.updatedAt) ||
                        0),
                  );

                  setRecipes(sortedItems);
                  setRecipesLoaded(true);
                },
                (error) => {
                  console.error(
                    "Recipe Costing Recipes realtime subscription failed:",
                    error,
                  );

                  if (
                    active &&
                    auth.currentUser?.uid ===
                      authenticatedUid
                  ) {
                    alert(
                      "Unable to load your Recipes from the database. Please check your connection and database permissions.",
                    );
                  }
                },
              );

            unsubscribeCosting =
              subscribeCostingRecords<CostingRecord>(
                authenticatedUid,
                (items) => {
                  if (
                    !active ||
                    auth.currentUser?.uid !==
                      authenticatedUid
                  ) {
                    return;
                  }

                  setCostingRecords(items);
                  setCostingLoaded(true);
                },
                (error) => {
                  console.error(
                    "Recipe Costing realtime subscription failed:",
                    error,
                  );

                  if (
                    active &&
                    auth.currentUser?.uid ===
                      authenticatedUid
                  ) {
                    alert(
                      "Unable to load your Recipe Costing records from the database. Please check your connection and database permissions.",
                    );
                  }
                },
              );
          } catch (error) {
            console.error(
              "Recipe Book migration failed:",
              error,
            );

            if (
              active &&
              auth.currentUser?.uid ===
                authenticatedUid
            ) {
              alert(
                "Unable to prepare your existing Recipe Book data for this account. Your browser data has not been deleted or changed.",
              );

              router.replace(
                "/myrecipebook",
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

      if (unsubscribeCosting) {
        unsubscribeCosting();
      }

      unsubscribeAuth();
    };
  }, [router]);

  useEffect(() => {
    return () => {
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

      if (actionTimerRef.current) {
        window.clearTimeout(
          actionTimerRef.current,
        );
      }
    };
  }, []);

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();

    return recipes.filter((recipe) => {
      const statusMatch =
        statusFilter === "All" ||
        recipe.status === statusFilter;

      const searchMatch =
        !q ||
        [
          recipe.code,
          recipe.name,
          recipe.courseCategory,
          recipe.cuisine,
          recipe.status,
          recipe.createdBy,
          recipe.ingredients
            .map((item) => item.name)
            .join(" "),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q);

      return statusMatch && searchMatch;
    });
  }, [recipes, search, statusFilter]);

  const totalRecipeValue = useMemo(
    () =>
      recipes.reduce(
        (sum, recipe) =>
          sum +
          recipeTotalCost(
            recipe,
            rawMaterials,
          ),
        0,
      ),
    [recipes, rawMaterials],
  );

  const averageCostPerPortion =
    useMemo(() => {
      if (!recipes.length) return 0;

      return (
        recipes.reduce(
          (sum, recipe) =>
            sum +
            recipeCostPerPortion(
              recipe,
              rawMaterials,
            ),
          0,
        ) / recipes.length
      );
    }, [recipes, rawMaterials]);

  const activeRecipes = useMemo(
    () =>
      recipes.filter(
        (recipe) =>
          recipe.status === "Active",
      ).length,
    [recipes],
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
    if (variant === "navigation") {
      return "Opening linked recipe module...";
    }

    if (variant === "export") {
      return "Preparing costing PDF...";
    }

    return "Action confirmed.";
  }

  function triggerClickFeedback(
    event: MouseEvent<HTMLElement>,
    label: string,
    variant: ActionToastVariant = "action",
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
      message: getToastMessage(variant),
    });

    burstTimerRef.current =
      window.setTimeout(() => {
        setClickBurst((current) =>
          current?.id === id
            ? null
            : current,
        );
      }, 980);

    toastTimerRef.current =
      window.setTimeout(() => {
        setActionToast((current) =>
          current?.id === id
            ? null
            : current,
        );
      }, 1550);
  }

  function openAnimatedLink(
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
    label: string,
  ) {
    event.preventDefault();

    triggerClickFeedback(
      event,
      label,
      "navigation",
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

  function getCostingRecord(
    recipeId: string,
  ) {
    return (
      costingRecords.find(
        (record) =>
          record.recipeId === recipeId,
      ) || {
        recipeId,
        markupPercent: 30,
        manualSellingPrice: 0,
        updatedAt: Date.now(),
      }
    );
  }

  function updateCosting(
    recipeId: string,
    key:
      | "markupPercent"
      | "manualSellingPrice",
    value: number,
  ) {
    if (!userId) {
      alert(
        "Please sign in to your Google account before updating Recipe Costing.",
      );
      return;
    }

    const existing =
      costingRecords.find(
        (record) =>
          record.recipeId === recipeId,
      );

    const nextValue =
      Number(value) || 0;

    const nextRecord: CostingRecord =
      existing
        ? {
            ...existing,
            [key]: nextValue,
            updatedAt: Date.now(),
          }
        : {
            recipeId,
            markupPercent:
              key === "markupPercent"
                ? nextValue
                : 30,
            manualSellingPrice:
              key ===
              "manualSellingPrice"
                ? nextValue
                : 0,
            updatedAt: Date.now(),
          };

    setCostingRecords((prev) => {
      const exists = prev.some(
        (record) =>
          record.recipeId === recipeId,
      );

      if (exists) {
        return prev.map((record) =>
          record.recipeId === recipeId
            ? nextRecord
            : record,
        );
      }

      return [...prev, nextRecord];
    });

    void saveCostingRecord(
      userId,
      nextRecord,
    ).catch((error) => {
      console.error(
        "Unable to save Recipe Costing record:",
        error,
      );

      alert(
        "Unable to save the Recipe Costing change. Please check your connection and try again.",
      );
    });
  }

  function printCosting(recipe: Recipe) {
    const record =
      getCostingRecord(recipe.id);

    const totalCost =
      recipeTotalCost(
        recipe,
        rawMaterials,
      );

    const portionCost =
      recipeCostPerPortion(
        recipe,
        rawMaterials,
      );

    const targetCostPercent =
      record.markupPercent > 0
        ? record.markupPercent
        : 30;

    const suggestedSellingPrice =
      targetCostPercent > 0
        ? portionCost /
          (targetCostPercent / 100)
        : 0;

    const sellingPrice =
      record.manualSellingPrice > 0
        ? record.manualSellingPrice
        : suggestedSellingPrice;

    const costPercent =
      sellingPrice > 0
        ? (portionCost /
            sellingPrice) *
          100
        : 0;

    const grossProfit =
      sellingPrice - portionCost;

    const grossMargin =
      sellingPrice > 0
        ? (grossProfit /
            sellingPrice) *
          100
        : 0;

    const rows = recipe.ingredients
      .map((item) => {
        const material =
          getMaterial(
            item,
            rawMaterials,
          );

        const baseUom =
          getLiveBaseUom(
            item,
            rawMaterials,
          );

        const unitCost =
          getLiveUnitCost(
            item,
            rawMaterials,
          );

        const qtyUsed =
          safeNumber(item.qtyUsed);

        const wastePercent =
          safeNumber(
            item.wastePercent ?? 0,
          );

        const effectiveQty =
          getEffectiveQty(item);

        const lineCost =
          getIngredientLineCost(
            item,
            rawMaterials,
          );

        return `
          <tr>
            <td>
              ${escapeHtml(
                material?.name ??
                  item.name,
              )}<br />
              <small>${escapeHtml(
                material?.code ??
                  item.code,
              )}</small>
            </td>

            <td>
              ${qtyUsed.toLocaleString(
                "en-PH",
              )}
              ${baseUom}
            </td>

            <td>
              ${percent(
                wastePercent,
              )}
            </td>

            <td>
              ${effectiveQty.toLocaleString(
                "en-PH",
              )}
              ${baseUom}
            </td>

            <td>
              ${money(unitCost)}
            </td>

            <td>
              ${money(lineCost)}
            </td>
          </tr>
        `;
      })
      .join("");

    const html = `
      <!doctype html>
      <html>
        <head>
          <title>${escapeHtml(
            recipe.name,
          )} Costing</title>

          <style>
            @page {
              size: A4 landscape;
              margin: 16mm;
            }

            body {
              font-family: Arial, sans-serif;
              color: #111;
              padding: 0;
              margin: 0;
            }

            header {
              border-bottom: 2px solid #d6a13a;
              padding-bottom: 16px;
              margin-bottom: 24px;
            }

            h1 {
              margin: 0;
              font-size: 30px;
            }

            .meta {
              margin-top: 8px;
              color: #555;
              font-size: 13px;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 18px;
            }

            th,
            td {
              border: 1px solid #ddd;
              padding: 10px;
              text-align: left;
              font-size: 12px;
              vertical-align: top;
            }

            th {
              background: #f7efe1;
            }

            small {
              color: #666;
              font-size: 10px;
            }

            .summary {
              display: grid;
              grid-template-columns:
                repeat(4, 1fr);
              gap: 10px;
              margin-top: 20px;
            }

            .box {
              border: 1px solid #ddd;
              padding: 12px;
              background: #fafafa;
            }

            .box strong {
              display: block;
              margin-top: 5px;
              font-size: 18px;
            }

            footer {
              margin-top: 36px;
              padding-top: 14px;
              border-top: 1px solid #ddd;
              font-size: 11px;
              color: #555;
            }
          </style>
        </head>

        <body>
          <header>
            <h1>
              ${escapeHtml(
                recipe.name,
              )}
            </h1>

            <div class="meta">
              Recipe Code:
              ${escapeHtml(
                recipe.code,
              )}
              |
              Course:
              ${escapeHtml(
                recipe.courseCategory,
              )}
              |
              Created By:
              ${escapeHtml(
                recipe.createdBy,
              )}
            </div>
          </header>

          <h2>Recipe Costing</h2>

          <table>
            <thead>
              <tr>
                <th>Ingredient</th>
                <th>Recipe Qty</th>
                <th>Waste %</th>
                <th>Costing Qty</th>
                <th>Unit Cost</th>
                <th>Line Cost</th>
              </tr>
            </thead>

            <tbody>
              ${rows}
            </tbody>
          </table>

          <div class="summary">
            <div class="box">
              Total Recipe Cost
              <strong>
                ${money(totalCost)}
              </strong>
            </div>

            <div class="box">
              Cost Per Portion
              <strong>
                ${money(portionCost)}
              </strong>
            </div>

            <div class="box">
              Target Cost %
              <strong>
                ${percent(
                  record.markupPercent,
                )}
              </strong>
            </div>

            <div class="box">
              Suggested Selling Price
              <strong>
                ${money(
                  suggestedSellingPrice,
                )}
              </strong>
            </div>

            <div class="box">
              Manual Selling Price
              <strong>
                ${money(
                  record.manualSellingPrice,
                )}
              </strong>
            </div>

            <div class="box">
              Food / Beverage Cost %
              <strong>
                ${percent(costPercent)}
              </strong>
            </div>

            <div class="box">
              Gross Profit
              <strong>
                ${money(grossProfit)}
              </strong>
            </div>

            <div class="box">
              Gross Margin
              <strong>
                ${percent(grossMargin)}
              </strong>
            </div>
          </div>

          <footer>
            Copyright © Chef Alex.
            Unauthorized duplication,
            reproduction, or distribution
            of this recipe and costing
            document is strictly
            prohibited.
          </footer>

          <script>
            window.print();
          </script>
        </body>
      </html>
    `;

    const printWindow = window.open(
      "",
      "_blank",
      "width=1200,height=900",
    );

    if (!printWindow) return;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }

  function renderActionFeedback() {
    return (
      <>
        {clickBurst && (
          <div
            key={`burst-${clickBurst.id}`}
            className="costing-click-fireworks"
            style={
              {
                "--burst-x":
                  `${clickBurst.x}px`,
                "--burst-y":
                  `${clickBurst.y}px`,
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
                    "--i": index,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        )}

        {actionToast && (
          <div
            key={`toast-${actionToast.id}`}
            className={`costing-action-toast costing-action-toast--${actionToast.variant}`}
            role="status"
          >
            <div
              className="costing-action-toast__fireworks"
              aria-hidden="true"
            >
              {Array.from({
                length: 18,
              }).map((_, index) => (
                <span
                  key={`${actionToast.id}-toast-${index}`}
                  style={
                    {
                      "--i": index,
                    } as CSSProperties
                  }
                />
              ))}
            </div>

            <div
              className="costing-action-toast__icon"
              aria-hidden="true"
            >
              {actionToast.variant ===
              "navigation"
                ? "→"
                : actionToast.variant ===
                    "export"
                  ? "PDF"
                  : "✦"}
            </div>

            <div className="costing-action-toast__copy">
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
    <main className="costing-page">
      <section className="costing-hero">
        <div>
          <p className="costing-eyebrow">
            Recipe System
          </p>

          <h1>Recipe Costing</h1>

          <p>
            Recipe cost, portion cost,
            markup, selling price, food
            cost percentage, and profit
            analysis.
          </p>
        </div>

        <div className="costing-hero-actions">
          <Link
            href="/myrecipebook/dashboard"
            className="costing-link costing-ui-control costing-ui-control--dashboard"
            onClick={(event) =>
              openAnimatedLink(
                event,
                "/myrecipebook/dashboard",
                "Dashboard",
              )
            }
          >
            Dashboard
          </Link>

          <Link
            href="/myrecipebook/recipes"
            className="costing-link costing-ui-control"
            onClick={(event) =>
              openAnimatedLink(
                event,
                "/myrecipebook/recipes",
                "Recipe Cards",
              )
            }
          >
            Recipe Cards
          </Link>

          <Link
            href="/myrecipebook/raw-materials"
            className="costing-link costing-ui-control"
            onClick={(event) =>
              openAnimatedLink(
                event,
                "/myrecipebook/raw-materials",
                "Raw Materials",
              )
            }
          >
            Raw Materials
          </Link>
        </div>
      </section>

      <section className="costing-stats">
        <article>
          <span>Total Recipes</span>
          <strong>
            {recipes.length}
          </strong>
        </article>

        <article>
          <span>Active Recipes</span>
          <strong>
            {activeRecipes}
          </strong>
        </article>

        <article>
          <span>
            Total Recipe Value
          </span>

          <strong>
            {money(totalRecipeValue)}
          </strong>
        </article>

        <article>
          <span>
            Average Portion Cost
          </span>

          <strong>
            {money(
              averageCostPerPortion,
            )}
          </strong>
        </article>
      </section>

      <section className="costing-table-card">
        <div className="costing-section-head">
          <div>
            <p className="costing-eyebrow">
              Costing Database
            </p>

            <h2>
              Recipe Cost Analysis
            </h2>
          </div>

          <div className="costing-filters">
            <input
              className="costing-search"
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              placeholder="Search recipe, course, cuisine, ingredient..."
            />

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target
                    .value as typeof statusFilter,
                )
              }
            >
              <option value="All">
                All Status
              </option>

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
          </div>
        </div>

        <div className="costing-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Recipe</th>
                <th>Course</th>
                <th>Status</th>
                <th>Recipe Cost</th>
                <th>Cost / Portion</th>
                <th>Target Cost %</th>
                <th>Suggested Price</th>
                <th>Manual Price</th>
                <th>Cost %</th>
                <th>Gross Profit</th>
                <th>Margin %</th>
                <th />
              </tr>
            </thead>

            <tbody>
              {filteredRecipes.map(
                (recipe) => {
                  const record =
                    getCostingRecord(
                      recipe.id,
                    );

                  const totalCost =
                    recipeTotalCost(
                      recipe,
                      rawMaterials,
                    );

                  const portionCost =
                    recipeCostPerPortion(
                      recipe,
                      rawMaterials,
                    );

                  const targetCostPercent =
                    record.markupPercent >
                    0
                      ? record.markupPercent
                      : 30;

                  const suggestedSellingPrice =
                    targetCostPercent > 0
                      ? portionCost /
                        (targetCostPercent /
                          100)
                      : 0;

                  const sellingPrice =
                    record.manualSellingPrice >
                    0
                      ? record.manualSellingPrice
                      : suggestedSellingPrice;

                  const costPercent =
                    sellingPrice > 0
                      ? (portionCost /
                          sellingPrice) *
                        100
                      : 0;

                  const grossProfit =
                    sellingPrice -
                    portionCost;

                  const grossMargin =
                    sellingPrice > 0
                      ? (grossProfit /
                          sellingPrice) *
                        100
                      : 0;

                  return (
                    <tr
                      key={recipe.id}
                    >
                      <td>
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
                        {money(
                          totalCost,
                        )}
                      </td>

                      <td>
                        {money(
                          portionCost,
                        )}
                      </td>

                      <td>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={
                            record.markupPercent
                          }
                          onChange={(
                            e,
                          ) =>
                            updateCosting(
                              recipe.id,
                              "markupPercent",
                              Number(
                                e.target
                                  .value,
                              ),
                            )
                          }
                        />
                      </td>

                      <td>
                        {money(
                          suggestedSellingPrice,
                        )}
                      </td>

                      <td>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={
                            record.manualSellingPrice
                          }
                          onChange={(
                            e,
                          ) =>
                            updateCosting(
                              recipe.id,
                              "manualSellingPrice",
                              Number(
                                e.target
                                  .value,
                              ),
                            )
                          }
                        />
                      </td>

                      <td>
                        {percent(
                          costPercent,
                        )}
                      </td>

                      <td>
                        {money(
                          grossProfit,
                        )}
                      </td>

                      <td>
                        {percent(
                          grossMargin,
                        )}
                      </td>

                      <td>
                        <button
                          type="button"
                          className="costing-small-btn costing-ui-control costing-ui-control--export"
                          onClick={(
                            event,
                          ) => {
                            triggerClickFeedback(
                              event,
                              `PDF ${recipe.name}`,
                              "export",
                            );

                            printCosting(
                              recipe,
                            );
                          }}
                        >
                          PDF
                        </button>
                      </td>
                    </tr>
                  );
                },
              )}

              {filteredRecipes.length ===
                0 && (
                <tr>
                  <td
                    colSpan={12}
                    className="costing-empty"
                  >
                    No recipe costing
                    records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {renderActionFeedback()}

      <style jsx global>{`
        .costing-page {
          width: min(
            1440px,
            calc(100% - 32px)
          );
          margin: 0 auto;
          padding: 112px 0 64px;
          color: #171d1f;
        }

        .costing-hero,
        .costing-table-card,
        .costing-stats article {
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
            0.78
          );
          box-shadow: 0 22px 70px
            rgba(
              11,
              15,
              16,
              0.1
            );
          backdrop-filter: blur(16px);
        }

        .costing-hero {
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

        .costing-eyebrow {
          margin: 0 0 10px;
          color: #9b6a20;
          font-size: 11px;
          font-weight: 950;
          letter-spacing: 0.18em;
          text-transform: uppercase;
        }

        .costing-hero h1,
        .costing-section-head h2 {
          margin: 0;
          color: #171d1f;
          letter-spacing: -0.07em;
        }

        .costing-hero h1 {
          font-size: clamp(
            48px,
            8vw,
            112px
          );
          line-height: 0.86;
        }

        .costing-hero p:not(
            .costing-eyebrow
          ) {
          max-width: 760px;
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

        .costing-hero-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .costing-link,
        .costing-small-btn {
          min-height: 42px;
          padding: 0 16px;
          border-radius: 999px;
          border: 1px solid
            rgba(
              214,
              161,
              58,
              0.22
            );
          cursor: pointer;
          text-decoration: none;
          color: #171d1f;
          background: rgba(
            255,
            255,
            255,
            0.78
          );
          font-size: 13px;
          font-weight: 900;
        }

        .costing-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .costing-small-btn {
          background: linear-gradient(
            135deg,
            #f0b94a,
            #d6a13a
          );
        }

        .costing-ui-control {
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

        .costing-ui-control::before {
          content: "";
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

        .costing-ui-control::after {
          content: "";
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
          transition:
            opacity 220ms ease;
          pointer-events: none;
        }

        .costing-ui-control:hover {
          transform:
            translateY(-7px)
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

        .costing-ui-control:hover::before {
          opacity: 1;
          animation:
            costingPremiumSweep
            760ms ease forwards;
        }

        .costing-ui-control:hover::after {
          opacity: 1;
        }

        .costing-ui-control:active {
          transform: scale(0.95);
        }

        .costing-ui-control--export:hover {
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

        .costing-stats {
          display: grid;
          grid-template-columns:
            repeat(
              4,
              minmax(0, 1fr)
            );
          gap: 14px;
          margin-bottom: 18px;
        }

        .costing-stats article {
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

        .costing-stats article:hover {
          transform:
            translateY(-5px);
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

        .costing-stats span {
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

        .costing-stats strong {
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

        .costing-table-card {
          padding: clamp(
            18px,
            3vw,
            30px
          );
          border-radius: 34px;
        }

        .costing-section-head {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          align-items: flex-end;
          margin-bottom: 20px;
        }

        .costing-section-head h2 {
          font-size: clamp(
            32px,
            4vw,
            62px
          );
          line-height: 0.94;
        }

        .costing-filters {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          justify-content: flex-end;
        }

        input,
        select {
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

        .costing-search {
          width: 360px;
        }

        .costing-filters select {
          width: 160px;
        }

        input:focus,
        select:focus {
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
          transform:
            translateY(-1px);
        }

        .costing-table-wrap {
          overflow-x: auto;
        }

        table {
          width: 100%;
          min-width: 1420px;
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
          transition:
            background 180ms ease,
            border-color 180ms ease;
        }

        tr:hover td {
          background: rgba(
            255,
            255,
            255,
            0.9
          );
          border-color: rgba(
            214,
            161,
            58,
            0.22
          );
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
          width: 110px;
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

        .costing-empty {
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

        .costing-action-toast {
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
            costingToastGrandEntrance
            420ms
            cubic-bezier(
              0.22,
              1,
              0.36,
              1
            )
            both;
        }

        .costing-action-toast__icon {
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
          animation:
            costingToastIconPop
            780ms ease both;
        }

        .costing-action-toast__copy
          strong {
          display: block;
          color: #171d1f;
          font-size: 14px;
          font-weight: 950;
        }

        .costing-action-toast__copy p {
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

        .costing-action-toast__fireworks {
          position: absolute;
          inset: 50% auto auto 50%;
          pointer-events: none;
        }

        .costing-action-toast__fireworks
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
          transform:
            rotate(var(--angle))
            translateX(0);
          animation:
            costingToastFirework
            900ms ease-out both;
        }

        .costing-click-fireworks {
          position: fixed;
          left: var(--burst-x);
          top: var(--burst-y);
          z-index: 2147483646;
          width: 1px;
          height: 1px;
          pointer-events: none;
        }

        .costing-click-fireworks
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
          transform:
            rotate(var(--angle))
            translateX(0);
          animation:
            costingClickFirework
            880ms ease-out both;
        }

        @keyframes costingPremiumSweep {
          from {
            transform:
              translateX(0)
              rotate(12deg);
          }

          to {
            transform:
              translateX(440%)
              rotate(12deg);
          }
        }

        @keyframes costingToastGrandEntrance {
          from {
            opacity: 0;
            transform:
              translateY(24px)
              scale(0.92);
          }

          to {
            opacity: 1;
            transform:
              translateY(0)
              scale(1);
          }
        }

        @keyframes costingToastIconPop {
          0% {
            transform:
              scale(0.72)
              rotate(-12deg);
          }

          55% {
            transform:
              scale(1.18)
              rotate(8deg);
          }

          100% {
            transform:
              scale(1)
              rotate(0deg);
          }
        }

        @keyframes costingToastFirework {
          0% {
            opacity: 1;
            transform:
              rotate(var(--angle))
              translateX(0)
              scale(1);
          }

          100% {
            opacity: 0;
            transform:
              rotate(var(--angle))
              translateX(118px)
              scale(0.15);
          }
        }

        @keyframes costingClickFirework {
          0% {
            opacity: 1;
            transform:
              rotate(var(--angle))
              translateX(0)
              scale(1);
          }

          62% {
            opacity: 1;
          }

          100% {
            opacity: 0;
            transform:
              rotate(var(--angle))
              translateX(96px)
              scale(0.12);
          }
        }

        @media (max-width: 1040px) {
          .costing-stats {
            grid-template-columns:
              repeat(
                2,
                minmax(0, 1fr)
              );
          }

          .costing-hero,
          .costing-section-head {
            display: grid;
          }

          .costing-filters {
            justify-content:
              flex-start;
          }
        }

        @media (max-width: 720px) {
          .costing-page {
            width: min(
              100% - 24px,
              1440px
            );
            padding-top: 96px;
          }

          .costing-stats {
            grid-template-columns:
              1fr;
          }

          .costing-search,
          .costing-filters select {
            width: 100%;
          }

          .costing-action-toast {
            right: 14px;
            bottom: 14px;
            min-width:
              calc(100vw - 28px);
          }
        }
      `}</style>
    </main>
  );
}