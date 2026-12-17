// /lib/myrecipebook-data.ts
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  runTransaction,
  setDoc,
  writeBatch,
  type DocumentData,
  type DocumentReference,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  getDownloadURL,
  ref as storageRef,
  uploadString,
} from 'firebase/storage';

import { db, storage } from './firebase';
import { FIREBASE_OWNER_UID } from './myrecipebook-mode';

const ROOT_COLLECTION = 'myrecipebook_users';
const RAW_COLLECTION = 'raw_materials';
const RECIPE_COLLECTION = 'recipes';
const STAFF_RECIPE_COLLECTION = 'staff_recipes';
const COSTING_COLLECTION = 'costing';

export const MY_RECIPE_BOOK_OWNER_UID = FIREBASE_OWNER_UID;

const FIRESTORE_BATCH_LIMIT = 400;
const STAFF_RECIPE_SCHEMA_VERSION = 1;

type StaffRecipeIngredient = {
  id: string;
  code: string;
  name: string;
  category: string;
  baseUom: string;
  qtyUsed: number;
  wastePercent: number;
};

type StaffRecipeDocument = {
  id: string;
  code: string;
  name: string;
  imageDataUrl: string;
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
  status: string;
  ingredients: StaffRecipeIngredient[];
  preparation: string;
  cookingProcedure: string;
  plating: string;
  serviceNotes: string;
  updatedAt: number;
  ownerUid: string;
  staffSchemaVersion: number;
};

type PendingBatchOperation =
  | {
      type: 'set';
      ref: DocumentReference<DocumentData>;
      data: DocumentData;
    }
  | {
      type: 'delete';
      ref: DocumentReference<DocumentData>;
    };

function ensureUid(uid: string) {
  const cleanUid = uid.trim();

  if (!cleanUid) {
    throw new Error(
      'Authenticated Firebase UID is required.',
    );
  }

  return cleanUid;
}

function sanitizeDocument<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value),
  ) as T;
}

function asRecord(
  value: unknown,
): Record<string, unknown> {
  if (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  ) {
    return value as Record<string, unknown>;
  }

  return {};
}

function stringValue(value: unknown) {
  return typeof value === 'string'
    ? value
    : '';
}

function numberValue(value: unknown) {
  const parsed = Number(value);

  return Number.isFinite(parsed)
    ? parsed
    : 0;
}

function userRoot(uid: string) {
  return doc(
    db,
    ROOT_COLLECTION,
    ensureUid(uid),
  );
}

function rawMaterialsCollection(uid: string) {
  return collection(
    userRoot(uid),
    RAW_COLLECTION,
  );
}

function recipesCollection(uid: string) {
  return collection(
    userRoot(uid),
    RECIPE_COLLECTION,
  );
}

function staffRecipesCollection(uid: string) {
  return collection(
    userRoot(uid),
    STAFF_RECIPE_COLLECTION,
  );
}

function costingCollection(uid: string) {
  return collection(
    userRoot(uid),
    COSTING_COLLECTION,
  );
}

function documentArrayFromSnapshot<T>(
  snapshot: {
    docs: Array<{
      data: () => DocumentData;
    }>;
  },
): T[] {
  return snapshot.docs.map(
    (item) =>
      item.data() as T,
  );
}

function createStaffRecipeDocument(
  ownerUid: string,
  recipe: unknown,
): StaffRecipeDocument {
  const source = asRecord(recipe);

  const ingredients =
    Array.isArray(
      source.ingredients,
    )
      ? source.ingredients
      : [];

  return sanitizeDocument({
    id: stringValue(
      source.id,
    ),

    code: stringValue(
      source.code,
    ),

    name: stringValue(
      source.name,
    ),

    imageDataUrl: stringValue(
      source.imageDataUrl,
    ),

    courseCategory: stringValue(
      source.courseCategory,
    ),

    chefNote: stringValue(
      source.chefNote,
    ),

    prepTime: stringValue(
      source.prepTime,
    ),

    cookTime: stringValue(
      source.cookTime,
    ),

    batchYield: stringValue(
      source.batchYield,
    ),

    portionYield: numberValue(
      source.portionYield,
    ),

    servingSize: stringValue(
      source.servingSize,
    ),

    cuisine: stringValue(
      source.cuisine,
    ),

    shelfLife: stringValue(
      source.shelfLife,
    ),

    calories: stringValue(
      source.calories,
    ),

    allergens: stringValue(
      source.allergens,
    ),

    plateGlass: stringValue(
      source.plateGlass,
    ),

    createdDate: stringValue(
      source.createdDate,
    ),

    createdBy: stringValue(
      source.createdBy,
    ),

    level: stringValue(
      source.level,
    ),

    equipmentNeeded: stringValue(
      source.equipmentNeeded,
    ),

    status: stringValue(
      source.status,
    ),

    ingredients:
      ingredients.map(
        (ingredientValue) => {
          const ingredient =
            asRecord(
              ingredientValue,
            );

          return {
            id: stringValue(
              ingredient.id,
            ),

            code: stringValue(
              ingredient.code,
            ),

            name: stringValue(
              ingredient.name,
            ),

            category: stringValue(
              ingredient.category,
            ),

            baseUom: stringValue(
              ingredient.baseUom,
            ),

            qtyUsed: numberValue(
              ingredient.qtyUsed,
            ),

            wastePercent:
              numberValue(
                ingredient.wastePercent,
              ),
          };
        },
      ),

    preparation: stringValue(
      source.preparation,
    ),

    cookingProcedure:
      stringValue(
        source.cookingProcedure,
      ),

    plating: stringValue(
      source.plating,
    ),

    serviceNotes: stringValue(
      source.serviceNotes,
    ),

    updatedAt: numberValue(
      source.updatedAt,
    ),

    ownerUid,

    staffSchemaVersion:
      STAFF_RECIPE_SCHEMA_VERSION,
  });
}

async function commitOperations(
  operations: PendingBatchOperation[],
) {
  for (
    let start = 0;
    start < operations.length;
    start += FIRESTORE_BATCH_LIMIT
  ) {
    const batch =
      writeBatch(db);

    const chunk =
      operations.slice(
        start,
        start +
          FIRESTORE_BATCH_LIMIT,
      );

    chunk.forEach(
      (operation) => {
        if (
          operation.type ===
          'set'
        ) {
          batch.set(
            operation.ref,
            operation.data,
            {
              merge: false,
            },
          );

          return;
        }

        batch.delete(
          operation.ref,
        );
      },
    );

    await batch.commit();
  }
}

export function subscribeRawMaterials<T>(
  uid: string,
  onData: (items: T[]) => void,
  onError?: (
    error: Error,
  ) => void,
): Unsubscribe {
  return onSnapshot(
    rawMaterialsCollection(uid),

    (snapshot) => {
      onData(
        documentArrayFromSnapshot<T>(
          snapshot,
        ),
      );
    },

    (error) => {
      onError?.(error);
    },
  );
}

export function subscribeRecipes<T>(
  uid: string,
  onData: (items: T[]) => void,
  onError?: (
    error: Error,
  ) => void,
): Unsubscribe {
  const cleanUid =
    ensureUid(uid);

  return onSnapshot(
    recipesCollection(
      cleanUid,
    ),

    {
      includeMetadataChanges:
        true,
    },

    (snapshot) => {
      /*
       * Do not publish an old local Firestore cache as the
       * authoritative Recipe Database.
       *
       * Dashboard, Recipes, and Recipe Costing must all receive
       * the actual server-backed recipe collection first.
       *
       * Once connected, Firestore continues pushing changes
       * here in realtime.
       */
      if (
        snapshot.metadata
          .fromCache
      ) {
        return;
      }

      onData(
        documentArrayFromSnapshot<T>(
          snapshot,
        ),
      );
    },

    (error) => {
      onError?.(error);
    },
  );
}

export function subscribeStaffRecipes<T>(
  ownerUid: string,
  onData: (items: T[]) => void,
  onError?: (
    error: Error,
  ) => void,
): Unsubscribe {
  const cleanOwnerUid =
    ensureUid(ownerUid);

  return onSnapshot(
    staffRecipesCollection(
      cleanOwnerUid,
    ),

    {
      includeMetadataChanges:
        true,
    },

    (snapshot) => {
      /*
       * Staff Recipe View must also wait for
       * the actual server-backed collection.
       */
      if (
        snapshot.metadata
          .fromCache
      ) {
        return;
      }

      onData(
        documentArrayFromSnapshot<T>(
          snapshot,
        ),
      );
    },

    (error) => {
      onError?.(error);
    },
  );
}

export function subscribeCostingRecords<T>(
  uid: string,
  onData: (items: T[]) => void,
  onError?: (
    error: Error,
  ) => void,
): Unsubscribe {
  return onSnapshot(
    costingCollection(uid),

    (snapshot) => {
      onData(
        documentArrayFromSnapshot<T>(
          snapshot,
        ),
      );
    },

    (error) => {
      onError?.(error);
    },
  );
}

export async function saveRawMaterial<
  T extends {
    id: string;
  },
>(
  uid: string,
  material: T,
) {
  const cleanUid =
    ensureUid(uid);

  if (!material.id) {
    throw new Error(
      'Raw Material ID is required.',
    );
  }

  const cleanMaterial =
    sanitizeDocument(
      material,
    );

  await setDoc(
    doc(
      rawMaterialsCollection(
        cleanUid,
      ),
      material.id,
    ),

    {
      ...cleanMaterial,
      ownerUid: cleanUid,
    },

    {
      merge: false,
    },
  );
}

export async function deleteRawMaterial(
  uid: string,
  materialId: string,
) {
  const cleanUid =
    ensureUid(uid);

  if (!materialId) {
    return;
  }

  await deleteDoc(
    doc(
      rawMaterialsCollection(
        cleanUid,
      ),
      materialId,
    ),
  );
}

async function normalizeRecipeImage<
  T extends {
    id: string;
    imageDataUrl?: string;
  },
>(
  uid: string,
  recipe: T,
): Promise<T> {
  const imageDataUrl =
    recipe.imageDataUrl?.trim();

  if (
    !imageDataUrl ||
    !imageDataUrl.startsWith(
      'data:image/',
    )
  ) {
    return recipe;
  }

  const imagePath =
    `myrecipebook/${uid}/recipes/${recipe.id}/cover`;

  const imageReference =
    storageRef(
      storage,
      imagePath,
    );

  await uploadString(
    imageReference,
    imageDataUrl,
    'data_url',
  );

  const downloadUrl =
    await getDownloadURL(
      imageReference,
    );

  return {
    ...recipe,
    imageDataUrl:
      downloadUrl,
  };
}

export async function saveRecipe<
  T extends {
    id: string;
    imageDataUrl?: string;
  },
>(
  uid: string,
  recipe: T,
  expectedUpdatedAt?: number,
) {
  const cleanUid =
    ensureUid(uid);

  if (!recipe.id) {
    throw new Error(
      'Recipe ID is required.',
    );
  }

  const recipeWithStoredImage =
    await normalizeRecipeImage(
      cleanUid,
      recipe,
    );

  const cleanRecipe =
    sanitizeDocument(
      recipeWithStoredImage,
    );

  const staffRecipe =
    createStaffRecipeDocument(
      cleanUid,
      recipeWithStoredImage,
    );

  /*
   * Full owner Recipe + sanitized Staff Recipe
   * are committed together.
   *
   * A successful save therefore cannot update
   * one collection without the other.
   */
  const ownerRef = doc(recipesCollection(cleanUid), recipe.id);
  const staffRef = doc(staffRecipesCollection(cleanUid), recipe.id);
  const ownerRecipe = { ...cleanRecipe, ownerUid: cleanUid };
  if (expectedUpdatedAt !== undefined) {
    await runTransaction(db, async (transaction) => {
      const current = await transaction.get(ownerRef);
      if (!current.exists() || (Number(current.data().updatedAt) || 0) !== expectedUpdatedAt) {
        throw new Error('The recipe changed while the command was running. Run the command again.');
      }
      transaction.set(ownerRef, ownerRecipe);
      transaction.set(staffRef, staffRecipe);
    });
  } else {
    const batch = writeBatch(db);
    batch.set(ownerRef, ownerRecipe);
    batch.set(staffRef, staffRecipe);
    await batch.commit();
  }

  return recipeWithStoredImage;
}

export async function deleteRecipe(
  uid: string,
  recipeId: string,
) {
  const cleanUid =
    ensureUid(uid);

  if (!recipeId) {
    return;
  }

  /*
   * Remove the owner Recipe and its
   * sanitized Staff Recipe atomically.
   */
  const batch =
    writeBatch(db);

  batch.delete(
    doc(
      recipesCollection(
        cleanUid,
      ),
      recipeId,
    ),
  );

  batch.delete(
    doc(
      staffRecipesCollection(
        cleanUid,
      ),
      recipeId,
    ),
  );

  await batch.commit();
}

export async function syncStaffRecipesFromOwner(
  uid: string,
) {
  const cleanUid =
    ensureUid(uid);

  /*
   * This synchronization is intended for the
   * Recipe Book owner account.
   *
   * It creates sanitized Staff Recipe records
   * for recipes that already existed before
   * Staff Recipe View was introduced.
   */
  const [
    recipeSnapshot,
    staffSnapshot,
  ] = await Promise.all([
    getDocs(
      recipesCollection(
        cleanUid,
      ),
    ),

    getDocs(
      staffRecipesCollection(
        cleanUid,
      ),
    ),
  ]);

  const existingStaffById =
    new Map(
      staffSnapshot.docs.map(
        (item) => [
          item.id,
          item.data(),
        ],
      ),
    );

  const sourceRecipeIds =
    new Set<string>();

  const operations:
    PendingBatchOperation[] = [];

  recipeSnapshot.docs.forEach(
    (item) => {
      const sourceRecipe =
        item.data();

      const recipeId =
        stringValue(
          sourceRecipe.id,
        ) || item.id;

      sourceRecipeIds.add(
        recipeId,
      );

      const staffRecipe =
        createStaffRecipeDocument(
          cleanUid,
          {
            ...sourceRecipe,
            id: recipeId,
          },
        );

      const existingStaffRecipe =
        existingStaffById.get(
          recipeId,
        );

      const existingUpdatedAt =
        numberValue(
          existingStaffRecipe
            ?.updatedAt,
        );

      const existingSchemaVersion =
        numberValue(
          existingStaffRecipe
            ?.staffSchemaVersion,
        );

      /*
       * Skip unchanged records.
       *
       * Schema version is also checked so
       * future sanitization changes can safely
       * rebuild old Staff Recipe documents.
       */
      if (
        existingStaffRecipe &&
        existingUpdatedAt ===
          staffRecipe.updatedAt &&
        existingSchemaVersion ===
          STAFF_RECIPE_SCHEMA_VERSION
      ) {
        return;
      }

      operations.push({
        type: 'set',

        ref: doc(
          staffRecipesCollection(
            cleanUid,
          ),
          recipeId,
        ),

        data: staffRecipe,
      });
    },
  );

  /*
   * If an owner recipe no longer exists,
   * remove its Staff Recipe counterpart.
   */
  staffSnapshot.docs.forEach(
    (item) => {
      if (
        sourceRecipeIds.has(
          item.id,
        )
      ) {
        return;
      }

      operations.push({
        type: 'delete',

        ref: doc(
          staffRecipesCollection(
            cleanUid,
          ),
          item.id,
        ),
      });
    },
  );

  /*
   * Operations are committed in controlled
   * chunks instead of issuing one Firestore
   * request for every recipe individually.
   */
  await commitOperations(
    operations,
  );

  return {
    totalRecipes:
      recipeSnapshot.size,

    changedRecords:
      operations.length,
  };
}

export async function saveCostingRecord<
  T extends {
    recipeId: string;
  },
>(
  uid: string,
  costingRecord: T,
) {
  const cleanUid =
    ensureUid(uid);

  if (
    !costingRecord.recipeId
  ) {
    throw new Error(
      'Recipe ID is required for costing.',
    );
  }

  const cleanRecord =
    sanitizeDocument(
      costingRecord,
    );

  await setDoc(
    doc(
      costingCollection(
        cleanUid,
      ),
      costingRecord.recipeId,
    ),

    {
      ...cleanRecord,
      ownerUid: cleanUid,
    },

    {
      merge: false,
    },
  );
}

export async function deleteCostingRecord(
  uid: string,
  recipeId: string,
) {
  const cleanUid =
    ensureUid(uid);

  if (!recipeId) {
    return;
  }

  await deleteDoc(
    doc(
      costingCollection(
        cleanUid,
      ),
      recipeId,
    ),
  );
}