// /lib/myrecipebook-data.ts
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  getDownloadURL,
  ref as storageRef,
  uploadString,
} from 'firebase/storage';

import { db, storage } from './firebase';

export const LEGACY_RAW_STORAGE_KEY =
  'myrecipebook:raw-materials:v1';
export const LEGACY_RECIPE_STORAGE_KEY =
  'myrecipebook:recipes:v1';
export const LEGACY_COSTING_STORAGE_KEY =
  'myrecipebook:costing:v1';

const LEGACY_MIGRATION_OWNER_KEY =
  'myrecipebook:migration-owner:v1';

const ROOT_COLLECTION = 'myrecipebook_users';
const RAW_COLLECTION = 'raw_materials';
const RECIPE_COLLECTION = 'recipes';
const COSTING_COLLECTION = 'costing';
const META_COLLECTION = 'meta';
const MIGRATION_DOCUMENT = 'legacy_v1';

export type RecipeBookMigrationCounts = {
  rawMaterials: number;
  recipes: number;
  costingRecords: number;
};

export type RecipeBookMigrationResult = {
  status:
    | 'migrated'
    | 'already-migrated'
    | 'no-legacy-data';
  counts: RecipeBookMigrationCounts;
};

export type LegacyRecipeBookSnapshot = {
  rawMaterials: DocumentData[];
  recipes: DocumentData[];
  costingRecords: DocumentData[];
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

function costingCollection(uid: string) {
  return collection(
    userRoot(uid),
    COSTING_COLLECTION,
  );
}

function migrationDocument(uid: string) {
  return doc(
    userRoot(uid),
    META_COLLECTION,
    MIGRATION_DOCUMENT,
  );
}

function parseLegacyArray(
  key: string,
): DocumentData[] {
  if (
    typeof window ===
    'undefined'
  ) {
    return [];
  }

  const raw =
    window.localStorage.getItem(
      key,
    );

  if (!raw) {
    return [];
  }

  try {
    const parsed =
      JSON.parse(raw);

    return Array.isArray(
      parsed,
    )
      ? parsed
      : [];
  } catch {
    return [];
  }
}

export function getLegacyRecipeBookSnapshot(): LegacyRecipeBookSnapshot {
  return {
    rawMaterials:
      parseLegacyArray(
        LEGACY_RAW_STORAGE_KEY,
      ),
    recipes:
      parseLegacyArray(
        LEGACY_RECIPE_STORAGE_KEY,
      ),
    costingRecords:
      parseLegacyArray(
        LEGACY_COSTING_STORAGE_KEY,
      ),
  };
}

export function hasLegacyRecipeBookData() {
  const snapshot =
    getLegacyRecipeBookSnapshot();

  return (
    snapshot.rawMaterials.length >
      0 ||
    snapshot.recipes.length > 0 ||
    snapshot.costingRecords.length >
      0
  );
}

export function getLegacyMigrationOwner() {
  if (
    typeof window ===
    'undefined'
  ) {
    return null;
  }

  return window.localStorage.getItem(
    LEGACY_MIGRATION_OWNER_KEY,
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
  return onSnapshot(
    recipesCollection(uid),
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
    sanitizeDocument(material);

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

  await setDoc(
    doc(
      recipesCollection(
        cleanUid,
      ),
      recipe.id,
    ),
    {
      ...cleanRecipe,
      ownerUid: cleanUid,
    },
    {
      merge: false,
    },
  );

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

  await deleteDoc(
    doc(
      recipesCollection(
        cleanUid,
      ),
      recipeId,
    ),
  );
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

  if (!costingRecord.recipeId) {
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

export async function getMigrationCompleted(
  uid: string,
) {
  const cleanUid =
    ensureUid(uid);

  const snapshot =
    await getDoc(
      migrationDocument(
        cleanUid,
      ),
    );

  return snapshot.exists();
}

/**
 * Compatibility shim for production pages that still import the
 * former legacy migration helper.
 *
 * Legacy browser-to-Firestore migration is retired. This function
 * intentionally performs no localStorage reads, Firestore writes,
 * Storage uploads, document replacements, or migration cleanup.
 *
 * The export remains temporarily so existing pages can be cleaned
 * one at a time without breaking the application build.
 */
export async function migrateLegacyRecipeBookData(
  uid: string,
): Promise<RecipeBookMigrationResult> {
  ensureUid(uid);

  return {
    status: 'no-legacy-data',
    counts: {
      rawMaterials: 0,
      recipes: 0,
      costingRecords: 0,
    },
  };
}

/**
 * Compatibility shim for the retired legacy cleanup helper.
 *
 * Browser recovery data is intentionally preserved. This function
 * performs no localStorage deletion.
 */
export async function clearLegacyRecipeBookDataAfterVerification(
  uid: string,
) {
  ensureUid(uid);
}