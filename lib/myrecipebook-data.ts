// /lib/myrecipebook-data.ts
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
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

function setLegacyMigrationOwner(
  uid: string,
) {
  if (
    typeof window ===
    'undefined'
  ) {
    return;
  }

  window.localStorage.setItem(
    LEGACY_MIGRATION_OWNER_KEY,
    ensureUid(uid),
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

/**
 * Checks only one document from the requested
 * user collection.
 *
 * This is intentionally lightweight because the
 * migration safety check only needs to know whether
 * cloud data already exists.
 */
async function collectionHasExistingData(
  uid: string,
  collectionName: string,
) {
  const cleanUid =
    ensureUid(uid);

  const snapshot =
    await getDocs(
      query(
        collection(
          userRoot(cleanUid),
          collectionName,
        ),
        limit(1),
      ),
    );

  return !snapshot.empty;
}

/**
 * Legacy browser data must never be migrated into
 * an account that already contains Recipe Book
 * cloud data.
 *
 * This prevents an older localStorage snapshot
 * from replacing newer Firestore documents.
 */
async function hasExistingRecipeBookCloudData(
  uid: string,
) {
  const cleanUid =
    ensureUid(uid);

  const [
    hasRawMaterials,
    hasRecipes,
    hasCosting,
  ] = await Promise.all([
    collectionHasExistingData(
      cleanUid,
      RAW_COLLECTION,
    ),
    collectionHasExistingData(
      cleanUid,
      RECIPE_COLLECTION,
    ),
    collectionHasExistingData(
      cleanUid,
      COSTING_COLLECTION,
    ),
  ]);

  return (
    hasRawMaterials ||
    hasRecipes ||
    hasCosting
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

async function writeDocumentsInChunks(
  uid: string,
  collectionName: string,
  documents: Array<{
    id: string;
    data: DocumentData;
  }>,
) {
  const cleanUid =
    ensureUid(uid);

  const chunkSize = 400;

  for (
    let start = 0;
    start < documents.length;
    start += chunkSize
  ) {
    const chunk =
      documents.slice(
        start,
        start + chunkSize,
      );

    const batch =
      writeBatch(db);

    for (
      const item of chunk
    ) {
      batch.set(
        doc(
          collection(
            userRoot(cleanUid),
            collectionName,
          ),
          item.id,
        ),
        {
          ...sanitizeDocument(
            item.data,
          ),
          ownerUid:
            cleanUid,
        },
        {
          merge: false,
        },
      );
    }

    await batch.commit();
  }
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

export async function migrateLegacyRecipeBookData(
  uid: string,
): Promise<RecipeBookMigrationResult> {
  const cleanUid =
    ensureUid(uid);

  if (
    typeof window ===
    'undefined'
  ) {
    throw new Error(
      'Legacy migration must run in the browser.',
    );
  }

  const existingOwner =
    getLegacyMigrationOwner();

  if (
    existingOwner &&
    existingOwner !==
      cleanUid
  ) {
    throw new Error(
      'This browser Recipe Book data is already assigned to another authenticated account. Migration has been blocked to protect account ownership.',
    );
  }

  const existingMigration =
    await getDoc(
      migrationDocument(
        cleanUid,
      ),
    );

  if (
    existingMigration.exists()
  ) {
    const data =
      existingMigration.data();

    return {
      status:
        'already-migrated',
      counts: {
        rawMaterials:
          Number(
            data.rawMaterials,
          ) || 0,
        recipes:
          Number(
            data.recipes,
          ) || 0,
        costingRecords:
          Number(
            data.costingRecords,
          ) || 0,
      },
    };
  }

  const legacy =
    getLegacyRecipeBookSnapshot();

  const counts: RecipeBookMigrationCounts =
    {
      rawMaterials:
        legacy.rawMaterials
          .length,
      recipes:
        legacy.recipes.length,
      costingRecords:
        legacy.costingRecords
          .length,
    };

  if (
    counts.rawMaterials ===
      0 &&
    counts.recipes === 0 &&
    counts.costingRecords ===
      0
  ) {
    return {
      status:
        'no-legacy-data',
      counts,
    };
  }

  /**
   * Critical migration protection:
   *
   * If this authenticated UID already contains any
   * Recipe Book cloud data, an older browser-local
   * snapshot is not allowed to write into it.
   *
   * This check happens before the first migration
   * write.
   */
  const existingCloudData =
    await hasExistingRecipeBookCloudData(
      cleanUid,
    );

  if (existingCloudData) {
    throw new Error(
      'Legacy Recipe Book migration has been blocked because this authenticated account already contains cloud data. This protects newer Firestore data from being overwritten by an older browser snapshot.',
    );
  }

  const rawMaterialDocuments =
    legacy.rawMaterials
      .filter(
        (item) =>
          typeof item.id ===
            'string' &&
          item.id.trim(),
      )
      .map((item) => ({
        id: String(
          item.id,
        ),
        data: item,
      }));

  await writeDocumentsInChunks(
    cleanUid,
    RAW_COLLECTION,
    rawMaterialDocuments,
  );

  for (
    const recipe of
    legacy.recipes
  ) {
    if (
      typeof recipe.id !==
        'string' ||
      !recipe.id.trim()
    ) {
      continue;
    }

    await saveRecipe(
      cleanUid,
      recipe as {
        id: string;
        imageDataUrl?: string;
        [key: string]: unknown;
      },
    );
  }

  const costingDocuments =
    legacy.costingRecords
      .filter(
        (item) =>
          typeof item.recipeId ===
            'string' &&
          item.recipeId.trim(),
      )
      .map((item) => ({
        id: String(
          item.recipeId,
        ),
        data: item,
      }));

  await writeDocumentsInChunks(
    cleanUid,
    COSTING_COLLECTION,
    costingDocuments,
  );

  await setDoc(
    migrationDocument(
      cleanUid,
    ),
    {
      version: 1,
      source:
        'legacy-localstorage-v1',
      rawMaterials:
        rawMaterialDocuments.length,
      recipes:
        legacy.recipes.filter(
          (item) =>
            typeof item.id ===
              'string' &&
            item.id.trim(),
        ).length,
      costingRecords:
        costingDocuments.length,
      completedAt:
        serverTimestamp(),
      ownerUid: cleanUid,
    },
    {
      merge: false,
    },
  );

  setLegacyMigrationOwner(
    cleanUid,
  );

  return {
    status: 'migrated',
    counts: {
      rawMaterials:
        rawMaterialDocuments.length,
      recipes:
        legacy.recipes.filter(
          (item) =>
            typeof item.id ===
              'string' &&
            item.id.trim(),
        ).length,
      costingRecords:
        costingDocuments.length,
    },
  };
}

export async function clearLegacyRecipeBookDataAfterVerification(
  uid: string,
) {
  const cleanUid =
    ensureUid(uid);

  if (
    typeof window ===
    'undefined'
  ) {
    return;
  }

  const migrationOwner =
    getLegacyMigrationOwner();

  if (
    migrationOwner !==
    cleanUid
  ) {
    throw new Error(
      'Legacy Recipe Book ownership does not match the authenticated user.',
    );
  }

  const migrationComplete =
    await getMigrationCompleted(
      cleanUid,
    );

  if (!migrationComplete) {
    throw new Error(
      'Legacy Recipe Book data cannot be cleared before migration verification.',
    );
  }

  window.localStorage.removeItem(
    LEGACY_RAW_STORAGE_KEY,
  );

  window.localStorage.removeItem(
    LEGACY_RECIPE_STORAGE_KEY,
  );

  window.localStorage.removeItem(
    LEGACY_COSTING_STORAGE_KEY,
  );
}