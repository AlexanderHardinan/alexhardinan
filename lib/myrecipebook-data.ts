// /lib/myrecipebook-data.ts
import {
  collection,
  deleteDoc,
  doc,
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

const ROOT_COLLECTION = 'myrecipebook_users';
const RAW_COLLECTION = 'raw_materials';
const RECIPE_COLLECTION = 'recipes';
const COSTING_COLLECTION = 'costing';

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
  const cleanUid = ensureUid(uid);

  return onSnapshot(
    recipesCollection(cleanUid),
    {
      includeMetadataChanges: true,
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
      if (snapshot.metadata.fromCache) {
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