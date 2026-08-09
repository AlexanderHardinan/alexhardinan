'use client';

import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';

import { auth, db } from '../../../../lib/firebase';

const TARGET_UID = 'eyAjJmcGFqdWSjpqbdHUGt6ftey1';

const EXPECTED_RAW_COUNT = 66;
const EXPECTED_RECIPE_COUNT = 19;

const ROOT_COLLECTION = 'myrecipebook_users';
const RAW_COLLECTION = 'raw_materials';
const RECIPE_COLLECTION = 'recipes';
const META_COLLECTION = 'meta';

const RECOVERY_META_DOCUMENT =
  'profile4_recovery_2026_08_08';

type JsonRecord = Record<string, unknown>;

type RecoveryValidation = {
  rawMaterials: JsonRecord[];
  recipes: JsonRecord[];
  rawCount: number;
  recipeCount: number;
  ingredientCount: number;
  referencedRawCount: number;
  embeddedImageCount: number;
  errors: string[];
};

type ExistingInspection = {
  existingRawCount: number;
  existingRecipeCount: number;
  rawCollisions: string[];
  recipeCollisions: string[];
};

function asNonEmptyString(value: unknown) {
  return typeof value === 'string' &&
    value.trim().length > 0
    ? value.trim()
    : '';
}

function isJsonRecord(
  value: unknown,
): value is JsonRecord {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

async function readJsonArray(file: File) {
  const text = await file.text();

  const parsed: unknown =
    JSON.parse(text);

  if (!Array.isArray(parsed)) {
    throw new Error(
      `${file.name} must contain a JSON array.`,
    );
  }

  return parsed;
}

function findDuplicates(
  values: string[],
) {
  const seen =
    new Set<string>();

  const duplicates =
    new Set<string>();

  for (const value of values) {
    if (seen.has(value)) {
      duplicates.add(value);
    } else {
      seen.add(value);
    }
  }

  return [...duplicates];
}

function validateRecoveryData(
  rawInput: unknown[],
  recipeInput: unknown[],
): RecoveryValidation {
  const errors: string[] = [];

  const rawMaterials =
    rawInput.filter(
      isJsonRecord,
    );

  const recipes =
    recipeInput.filter(
      isJsonRecord,
    );

  if (
    rawMaterials.length !==
    rawInput.length
  ) {
    errors.push(
      'The Raw Materials file contains one or more invalid records.',
    );
  }

  if (
    recipes.length !==
    recipeInput.length
  ) {
    errors.push(
      'The Recipes file contains one or more invalid records.',
    );
  }

  if (
    rawMaterials.length !==
    EXPECTED_RAW_COUNT
  ) {
    errors.push(
      `Expected ${EXPECTED_RAW_COUNT} recovered Raw Materials, but found ${rawMaterials.length}.`,
    );
  }

  if (
    recipes.length !==
    EXPECTED_RECIPE_COUNT
  ) {
    errors.push(
      `Expected ${EXPECTED_RECIPE_COUNT} recovered Recipes, but found ${recipes.length}.`,
    );
  }

  const rawIds: string[] = [];
  const rawCodes: string[] = [];

  rawMaterials.forEach(
    (item, index) => {
      const id =
        asNonEmptyString(
          item.id,
        );

      const code =
        asNonEmptyString(
          item.code,
        );

      const name =
        asNonEmptyString(
          item.name,
        );

      if (!id) {
        errors.push(
          `Raw Material #${index + 1} has no valid id.`,
        );
      } else {
        rawIds.push(id);
      }

      if (!code) {
        errors.push(
          `Raw Material #${index + 1} has no valid code.`,
        );
      } else {
        rawCodes.push(code);
      }

      if (!name) {
        errors.push(
          `Raw Material #${index + 1} has no valid name.`,
        );
      }
    },
  );

  const duplicateRawIds =
    findDuplicates(rawIds);

  const duplicateRawCodes =
    findDuplicates(rawCodes);

  if (
    duplicateRawIds.length > 0
  ) {
    errors.push(
      `Duplicate Raw Material IDs: ${duplicateRawIds.join(
        ', ',
      )}`,
    );
  }

  if (
    duplicateRawCodes.length > 0
  ) {
    errors.push(
      `Duplicate Raw Material codes: ${duplicateRawCodes.join(
        ', ',
      )}`,
    );
  }

  const rawIdSet =
    new Set(rawIds);

  const recipeIds: string[] =
    [];

  const recipeCodes: string[] =
    [];

  const ingredientIds: string[] =
    [];

  const referencedRawIds =
    new Set<string>();

  let ingredientCount = 0;
  let embeddedImageCount = 0;

  recipes.forEach(
    (
      recipe,
      recipeIndex,
    ) => {
      const recipeId =
        asNonEmptyString(
          recipe.id,
        );

      const recipeCode =
        asNonEmptyString(
          recipe.code,
        );

      const recipeName =
        asNonEmptyString(
          recipe.name,
        );

      if (!recipeId) {
        errors.push(
          `Recipe #${recipeIndex + 1} has no valid id.`,
        );
      } else {
        recipeIds.push(
          recipeId,
        );
      }

      if (!recipeCode) {
        errors.push(
          `Recipe #${recipeIndex + 1} has no valid code.`,
        );
      } else {
        recipeCodes.push(
          recipeCode,
        );
      }

      if (!recipeName) {
        errors.push(
          `Recipe #${recipeIndex + 1} has no valid name.`,
        );
      }

      if (
        typeof recipe.imageDataUrl ===
          'string' &&
        recipe.imageDataUrl.startsWith(
          'data:image/',
        )
      ) {
        embeddedImageCount += 1;
      }

      const estimatedBytes =
        new Blob([
          JSON.stringify(
            recipe,
          ),
        ]).size;

      if (
        estimatedBytes >
        900_000
      ) {
        errors.push(
          `Recipe ${
            recipeName ||
            recipeId ||
            `#${recipeIndex + 1}`
          } is too large for the safe recovery limit (${estimatedBytes.toLocaleString()} bytes).`,
        );
      }

      if (
        !Array.isArray(
          recipe.ingredients,
        )
      ) {
        errors.push(
          `Recipe ${
            recipeName ||
            recipeId ||
            `#${recipeIndex + 1}`
          } has no valid ingredients array.`,
        );

        return;
      }

      recipe.ingredients.forEach(
        (
          ingredient,
          ingredientIndex,
        ) => {
          ingredientCount += 1;

          if (
            !isJsonRecord(
              ingredient,
            )
          ) {
            errors.push(
              `Recipe ${
                recipeName ||
                recipeId ||
                `#${recipeIndex + 1}`
              } ingredient #${ingredientIndex + 1} is invalid.`,
            );

            return;
          }

          const ingredientId =
            asNonEmptyString(
              ingredient.id,
            );

          const rawMaterialId =
            asNonEmptyString(
              ingredient.rawMaterialId,
            );

          if (!ingredientId) {
            errors.push(
              `Recipe ${
                recipeName ||
                recipeId ||
                `#${recipeIndex + 1}`
              } ingredient #${ingredientIndex + 1} has no valid ingredient id.`,
            );
          } else {
            ingredientIds.push(
              ingredientId,
            );
          }

          if (
            !rawMaterialId
          ) {
            errors.push(
              `Recipe ${
                recipeName ||
                recipeId ||
                `#${recipeIndex + 1}`
              } ingredient #${ingredientIndex + 1} has no rawMaterialId.`,
            );

            return;
          }

          referencedRawIds.add(
            rawMaterialId,
          );

          if (
            !rawIdSet.has(
              rawMaterialId,
            )
          ) {
            errors.push(
              `Recipe ${
                recipeName ||
                recipeId ||
                `#${recipeIndex + 1}`
              } references missing Raw Material ID ${rawMaterialId}.`,
            );
          }
        },
      );
    },
  );

  const duplicateRecipeIds =
    findDuplicates(
      recipeIds,
    );

  const duplicateRecipeCodes =
    findDuplicates(
      recipeCodes,
    );

  const duplicateIngredientIds =
    findDuplicates(
      ingredientIds,
    );

  if (
    duplicateRecipeIds.length >
    0
  ) {
    errors.push(
      `Duplicate Recipe IDs: ${duplicateRecipeIds.join(
        ', ',
      )}`,
    );
  }

  if (
    duplicateRecipeCodes.length >
    0
  ) {
    errors.push(
      `Duplicate Recipe codes: ${duplicateRecipeCodes.join(
        ', ',
      )}`,
    );
  }

  if (
    duplicateIngredientIds.length >
    0
  ) {
    errors.push(
      `Duplicate ingredient IDs: ${duplicateIngredientIds.join(
        ', ',
      )}`,
    );
  }

  return {
    rawMaterials,
    recipes,
    rawCount:
      rawMaterials.length,
    recipeCount:
      recipes.length,
    ingredientCount,
    referencedRawCount:
      referencedRawIds.size,
    embeddedImageCount,
    errors,
  };
}

export default function RecoverProfile4Page() {
  const [
    authReady,
    setAuthReady,
  ] = useState(false);

  const [user, setUser] =
    useState<User | null>(
      null,
    );

  const [
    rawFile,
    setRawFile,
  ] =
    useState<File | null>(
      null,
    );

  const [
    recipeFile,
    setRecipeFile,
  ] =
    useState<File | null>(
      null,
    );

  const [
    validation,
    setValidation,
  ] =
    useState<RecoveryValidation | null>(
      null,
    );

  const [
    inspection,
    setInspection,
  ] =
    useState<ExistingInspection | null>(
      null,
    );

  const [busy, setBusy] =
    useState(false);

  const [
    status,
    setStatus,
  ] = useState('');

  const [error, setError] =
    useState('');

  const [
    confirmedBackup,
    setConfirmedBackup,
  ] = useState(false);

  useEffect(() => {
    const unsubscribe =
      onAuthStateChanged(
        auth,
        (nextUser) => {
          setUser(nextUser);
          setAuthReady(true);
        },
      );

    return unsubscribe;
  }, []);

  const correctAccount =
    user?.uid === TARGET_UID;

  const canRestore =
    useMemo(() => {
      return Boolean(
        correctAccount &&
          validation &&
          validation.errors
            .length === 0 &&
          inspection &&
          inspection
            .rawCollisions
            .length === 0 &&
          inspection
            .recipeCollisions
            .length === 0 &&
          confirmedBackup &&
          !busy,
      );
    }, [
      busy,
      confirmedBackup,
      correctAccount,
      inspection,
      validation,
    ]);

  async function validateFiles() {
    if (
      !rawFile ||
      !recipeFile
    ) {
      setError(
        'Select both recovered JSON files first.',
      );

      return;
    }

    if (
      !user ||
      user.uid !==
        TARGET_UID
    ) {
      setError(
        'You are not signed in with the confirmed recovery account.',
      );

      return;
    }

    setBusy(true);
    setError('');
    setStatus(
      'Reading and validating the recovered files...',
    );

    setValidation(null);
    setInspection(null);

    try {
      const [
        rawInput,
        recipeInput,
      ] = await Promise.all([
        readJsonArray(
          rawFile,
        ),

        readJsonArray(
          recipeFile,
        ),
      ]);

      const nextValidation =
        validateRecoveryData(
          rawInput,
          recipeInput,
        );

      setValidation(
        nextValidation,
      );

      if (
        nextValidation.errors
          .length > 0
      ) {
        setStatus(
          'Validation stopped. Nothing was written to Firebase.',
        );

        return;
      }

      setStatus(
        'Recovery files are valid. Checking Firestore for ID collisions...',
      );

      const [
        existingRawSnapshot,
        existingRecipeSnapshot,
      ] = await Promise.all([
        getDocs(
          collection(
            db,
            ROOT_COLLECTION,
            TARGET_UID,
            RAW_COLLECTION,
          ),
        ),

        getDocs(
          collection(
            db,
            ROOT_COLLECTION,
            TARGET_UID,
            RECIPE_COLLECTION,
          ),
        ),
      ]);

      const existingRawIds =
        new Set(
          existingRawSnapshot.docs.map(
            (item) =>
              item.id,
          ),
        );

      const existingRecipeIds =
        new Set(
          existingRecipeSnapshot.docs.map(
            (item) =>
              item.id,
          ),
        );

      const rawCollisions =
        nextValidation.rawMaterials
          .map((item) =>
            asNonEmptyString(
              item.id,
            ),
          )
          .filter(
            (id) =>
              id &&
              existingRawIds.has(
                id,
              ),
          );

      const recipeCollisions =
        nextValidation.recipes
          .map((item) =>
            asNonEmptyString(
              item.id,
            ),
          )
          .filter(
            (id) =>
              id &&
              existingRecipeIds.has(
                id,
              ),
          );

      const nextInspection: ExistingInspection =
        {
          existingRawCount:
            existingRawSnapshot.size,

          existingRecipeCount:
            existingRecipeSnapshot.size,

          rawCollisions,

          recipeCollisions,
        };

      setInspection(
        nextInspection,
      );

      if (
        rawCollisions.length >
          0 ||
        recipeCollisions.length >
          0
      ) {
        setStatus(
          'Recovery is blocked because one or more recovered IDs already exist in Firestore. Nothing was written.',
        );

        return;
      }

      setStatus(
        'Validation passed. No recovered IDs collide with the existing Firestore documents. Recovery is ready.',
      );
    } catch (caughtError) {
      console.error(
        'Recovery validation failed:',
        caughtError,
      );

      setError(
        caughtError instanceof
          Error
          ? caughtError.message
          : 'Unable to validate the recovery files.',
      );

      setStatus(
        'Nothing was written to Firebase.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function restoreRecoveredData() {
    if (
      !canRestore ||
      !validation ||
      !inspection ||
      !user
    ) {
      return;
    }

    setBusy(true);
    setError('');

    setStatus(
      'Performing final safety checks...',
    );

    try {
      if (
        user.uid !==
          TARGET_UID ||
        auth.currentUser
          ?.uid !==
          TARGET_UID
      ) {
        throw new Error(
          'Authenticated account changed. Recovery has been stopped.',
        );
      }

      const [
        currentRawSnapshot,
        currentRecipeSnapshot,
      ] = await Promise.all([
        getDocs(
          collection(
            db,
            ROOT_COLLECTION,
            TARGET_UID,
            RAW_COLLECTION,
          ),
        ),

        getDocs(
          collection(
            db,
            ROOT_COLLECTION,
            TARGET_UID,
            RECIPE_COLLECTION,
          ),
        ),
      ]);

      const currentRawIds =
        new Set(
          currentRawSnapshot.docs.map(
            (item) =>
              item.id,
          ),
        );

      const currentRecipeIds =
        new Set(
          currentRecipeSnapshot.docs.map(
            (item) =>
              item.id,
          ),
        );

      const newRawCollisions =
        validation.rawMaterials
          .map((item) =>
            asNonEmptyString(
              item.id,
            ),
          )
          .filter(
            (id) =>
              id &&
              currentRawIds.has(
                id,
              ),
          );

      const newRecipeCollisions =
        validation.recipes
          .map((item) =>
            asNonEmptyString(
              item.id,
            ),
          )
          .filter(
            (id) =>
              id &&
              currentRecipeIds.has(
                id,
              ),
          );

      if (
        newRawCollisions.length >
          0 ||
        newRecipeCollisions.length >
          0
      ) {
        throw new Error(
          'Firestore changed after validation and now contains recovered IDs. Recovery was stopped before writing anything.',
        );
      }

      setStatus(
        `Restoring ${validation.rawCount} Raw Materials and ${validation.recipeCount} Recipes in one atomic Firestore batch...`,
      );

      const batch =
        writeBatch(db);

      for (
        const material of
        validation.rawMaterials
      ) {
        const id =
          asNonEmptyString(
            material.id,
          );

        batch.set(
          doc(
            db,
            ROOT_COLLECTION,
            TARGET_UID,
            RAW_COLLECTION,
            id,
          ),
          {
            ...material,
            ownerUid:
              TARGET_UID,
          },
          {
            merge: false,
          },
        );
      }

      for (
        const recipe of
        validation.recipes
      ) {
        const id =
          asNonEmptyString(
            recipe.id,
          );

        batch.set(
          doc(
            db,
            ROOT_COLLECTION,
            TARGET_UID,
            RECIPE_COLLECTION,
            id,
          ),
          {
            ...recipe,
            ownerUid:
              TARGET_UID,
          },
          {
            merge: false,
          },
        );
      }

      batch.set(
        doc(
          db,
          ROOT_COLLECTION,
          TARGET_UID,
          META_COLLECTION,
          RECOVERY_META_DOCUMENT,
        ),
        {
          source:
            'chrome-profile-4-recovery-json',

          recoveredRawMaterials:
            validation.rawCount,

          recoveredRecipes:
            validation.recipeCount,

          recoveredIngredients:
            validation.ingredientCount,

          referencedRawMaterials:
            validation.referencedRawCount,

          embeddedRecipeImages:
            validation.embeddedImageCount,

          preservedExistingRawMaterials:
            currentRawSnapshot.size,

          preservedExistingRecipes:
            currentRecipeSnapshot.size,

          costingRecordsRestored:
            0,

          ownerUid:
            TARGET_UID,

          completedAt:
            serverTimestamp(),
        },
        {
          merge: false,
        },
      );

      await batch.commit();

      setStatus(
        `RECOVERY COMPLETE: restored ${validation.rawCount} Raw Materials and ${validation.recipeCount} Recipes. Existing Firestore documents were preserved. No Costing records were changed.`,
      );
    } catch (caughtError) {
      console.error(
        'Profile 4 recovery failed:',
        caughtError,
      );

      setError(
        caughtError instanceof
          Error
          ? caughtError.message
          : 'Recovery failed before completion.',
      );

      setStatus(
        'Recovery did not complete. Do not delete your JSON files or Chrome backup.',
      );
    } finally {
      setBusy(false);
    }
  }

  if (!authReady) {
    return null;
  }

  return (
    <main className="recovery-page">
      <section className="recovery-card">
        <div className="recovery-badge">
          ONE-TIME DATA RECOVERY
        </div>

        <h1>
          Recipe Book Profile 4
          Recovery
        </h1>

        <p className="recovery-intro">
          Restores the verified
          Profile 4 recovery files
          into the confirmed
          Firebase account. This
          tool never deletes
          existing Firestore data
          and never clears browser
          storage.
        </p>

        <div className="recovery-account">
          <span>
            Authenticated account
          </span>

          <strong>
            {user?.email ||
              'Not signed in'}
          </strong>

          <code>
            {user?.uid ||
              'No Firebase UID'}
          </code>
        </div>

        {!user && (
          <div className="recovery-alert recovery-alert--error">
            Sign in at
            /myrecipebook with the
            confirmed Google account
            first.
          </div>
        )}

        {user &&
          !correctAccount && (
            <div className="recovery-alert recovery-alert--error">
              Recovery blocked. This
              Google account does not
              match the confirmed
              Firebase UID.
            </div>
          )}

        {correctAccount && (
          <>
            <div className="recovery-grid">
              <label className="recovery-upload">
                <span>
                  Recovered Raw
                  Materials
                </span>

                <strong>
                  BEST-raw-materials.json
                </strong>

                <input
                  type="file"
                  accept=".json,application/json,text/plain"
                  disabled={busy}
                  onChange={(
                    event,
                  ) => {
                    setRawFile(
                      event.target
                        .files?.[0] ||
                        null,
                    );

                    setValidation(
                      null,
                    );

                    setInspection(
                      null,
                    );

                    setStatus('');
                    setError('');
                  }}
                />

                <small>
                  {rawFile?.name ||
                    'No file selected'}
                </small>
              </label>

              <label className="recovery-upload">
                <span>
                  Recovered Recipes
                </span>

                <strong>
                  BEST-recipes.json
                </strong>

                <input
                  type="file"
                  accept=".json,application/json,text/plain"
                  disabled={busy}
                  onChange={(
                    event,
                  ) => {
                    setRecipeFile(
                      event.target
                        .files?.[0] ||
                        null,
                    );

                    setValidation(
                      null,
                    );

                    setInspection(
                      null,
                    );

                    setStatus('');
                    setError('');
                  }}
                />

                <small>
                  {recipeFile?.name ||
                    'No file selected'}
                </small>
              </label>
            </div>

            <button
              type="button"
              className="recovery-button recovery-button--validate"
              onClick={() =>
                void validateFiles()
              }
              disabled={
                !rawFile ||
                !recipeFile ||
                busy
              }
            >
              {busy
                ? 'Processing…'
                : 'Validate Recovery Files'}
            </button>

            {validation && (
              <section className="recovery-results">
                <article>
                  <span>
                    Raw Materials
                  </span>

                  <strong>
                    {
                      validation.rawCount
                    }
                  </strong>

                  <small>
                    Expected:{' '}
                    {
                      EXPECTED_RAW_COUNT
                    }
                  </small>
                </article>

                <article>
                  <span>
                    Recipes
                  </span>

                  <strong>
                    {
                      validation.recipeCount
                    }
                  </strong>

                  <small>
                    Expected:{' '}
                    {
                      EXPECTED_RECIPE_COUNT
                    }
                  </small>
                </article>

                <article>
                  <span>
                    Ingredients
                  </span>

                  <strong>
                    {
                      validation.ingredientCount
                    }
                  </strong>

                  <small>
                    linked ingredient
                    rows
                  </small>
                </article>

                <article>
                  <span>
                    Raw IDs Referenced
                  </span>

                  <strong>
                    {
                      validation.referencedRawCount
                    }
                  </strong>

                  <small>
                    must all exist in
                    recovery
                  </small>
                </article>

                <article>
                  <span>
                    Embedded Images
                  </span>

                  <strong>
                    {
                      validation.embeddedImageCount
                    }
                  </strong>

                  <small>
                    preserved as
                    recovered
                  </small>
                </article>

                <article>
                  <span>
                    Validation Errors
                  </span>

                  <strong>
                    {
                      validation.errors
                        .length
                    }
                  </strong>

                  <small>
                    must be zero
                  </small>
                </article>
              </section>
            )}

            {validation &&
              validation.errors
                .length > 0 && (
                <div className="recovery-alert recovery-alert--error">
                  <strong>
                    Validation failed.
                  </strong>

                  <ul>
                    {validation.errors.map(
                      (item) => (
                        <li
                          key={
                            item
                          }
                        >
                          {
                            item
                          }
                        </li>
                      ),
                    )}
                  </ul>
                </div>
              )}

            {inspection && (
              <section className="recovery-inspection">
                <div>
                  <span>
                    Existing
                    Firestore Raw
                    Materials
                  </span>

                  <strong>
                    {
                      inspection.existingRawCount
                    }
                  </strong>
                </div>

                <div>
                  <span>
                    Existing
                    Firestore Recipes
                  </span>

                  <strong>
                    {
                      inspection.existingRecipeCount
                    }
                  </strong>
                </div>

                <div>
                  <span>
                    Raw ID
                    Collisions
                  </span>

                  <strong>
                    {
                      inspection
                        .rawCollisions
                        .length
                    }
                  </strong>
                </div>

                <div>
                  <span>
                    Recipe ID
                    Collisions
                  </span>

                  <strong>
                    {
                      inspection
                        .recipeCollisions
                        .length
                    }
                  </strong>
                </div>
              </section>
            )}

            {inspection &&
              (inspection
                .rawCollisions
                .length > 0 ||
                inspection
                  .recipeCollisions
                  .length >
                  0) && (
                <div className="recovery-alert recovery-alert--error">
                  <strong>
                    Recovery blocked
                    to prevent
                    overwriting.
                  </strong>

                  {inspection
                    .rawCollisions
                    .length > 0 && (
                    <p>
                      Raw Material
                      collisions:{' '}
                      {inspection.rawCollisions.join(
                        ', ',
                      )}
                    </p>
                  )}

                  {inspection
                    .recipeCollisions
                    .length >
                    0 && (
                    <p>
                      Recipe
                      collisions:{' '}
                      {inspection.recipeCollisions.join(
                        ', ',
                      )}
                    </p>
                  )}
                </div>
              )}

            {validation &&
              validation.errors
                .length === 0 &&
              inspection &&
              inspection
                .rawCollisions
                .length === 0 &&
              inspection
                .recipeCollisions
                .length ===
                0 && (
                <div className="recovery-ready">
                  <strong>
                    Verified recovery
                    package ready
                  </strong>

                  <p>
                    This will add the
                    recovered 66 Raw
                    Materials and 19
                    Recipes without
                    deleting the older
                    Firestore
                    documents. Costing
                    will not be
                    touched. Embedded
                    recipe images will
                    remain exactly as
                    recovered and will
                    not be uploaded to
                    Storage during this
                    recovery.
                  </p>

                  <label className="recovery-confirm">
                    <input
                      type="checkbox"
                      checked={
                        confirmedBackup
                      }
                      disabled={
                        busy
                      }
                      onChange={(
                        event,
                      ) =>
                        setConfirmedBackup(
                          event
                            .target
                            .checked,
                        )
                      }
                    />

                    <span>
                      I confirm the
                      Profile 4 Chrome
                      backup and
                      recovered JSON
                      files are safely
                      preserved.
                    </span>
                  </label>

                  <button
                    type="button"
                    className="recovery-button recovery-button--restore"
                    disabled={
                      !canRestore
                    }
                    onClick={() =>
                      void restoreRecoveredData()
                    }
                  >
                    {busy
                      ? 'Restoring…'
                      : 'Restore 66 Raw Materials + 19 Recipes'}
                  </button>
                </div>
              )}
          </>
        )}

        {status && (
          <div className="recovery-status">
            {status}
          </div>
        )}

        {error && (
          <div className="recovery-alert recovery-alert--error">
            {error}
          </div>
        )}

        <div className="recovery-safety">
          <strong>
            Recovery safety rules
          </strong>

          <p>
            Existing Firestore
            documents are preserved.
            The recovery files are
            validated before writing.
            The final write is one
            atomic Firestore batch. No
            Storage upload,
            localStorage clearing,
            costing write, or document
            deletion occurs on this
            page.
          </p>
        </div>
      </section>

      <style jsx>{`
        .recovery-page {
          min-height: 100vh;
          padding: 96px 20px 64px;
          background:
            radial-gradient(
              circle at top left,
              rgba(214, 161, 58, 0.12),
              transparent 32%
            ),
            #0b0d0e;
          color: #f7f4eb;
        }

        .recovery-card {
          width: min(980px, 100%);
          margin: 0 auto;
          padding: clamp(24px, 5vw, 48px);
          border: 1px solid
            rgba(214, 161, 58, 0.28);
          border-radius: 30px;
          background: rgba(
            18,
            20,
            21,
            0.96
          );
          box-shadow: 0 30px 90px
            rgba(0, 0, 0, 0.34);
        }

        .recovery-badge {
          display: inline-flex;
          padding: 8px 12px;
          border-radius: 999px;
          background: rgba(
            214,
            161,
            58,
            0.12
          );
          color: #f0b94a;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 0.12em;
        }

        h1 {
          margin: 16px 0 0;
          font-size: clamp(
            34px,
            6vw,
            64px
          );
          line-height: 0.98;
          letter-spacing: -0.05em;
        }

        .recovery-intro {
          max-width: 760px;
          margin: 18px 0 0;
          color: rgba(
            247,
            244,
            235,
            0.68
          );
          line-height: 1.7;
        }

        .recovery-account,
        .recovery-results,
        .recovery-inspection,
        .recovery-safety,
        .recovery-ready,
        .recovery-status {
          margin-top: 22px;
          border: 1px solid
            rgba(255, 255, 255, 0.08);
          border-radius: 20px;
          background: rgba(
            255,
            255,
            255,
            0.035
          );
        }

        .recovery-account {
          display: grid;
          gap: 6px;
          padding: 18px;
        }

        .recovery-account span,
        .recovery-results span,
        .recovery-inspection span {
          color: rgba(
            247,
            244,
            235,
            0.52
          );
          font-size: 11px;
          font-weight: 850;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .recovery-account code {
          color: #f0b94a;
          overflow-wrap: anywhere;
        }

        .recovery-grid {
          display: grid;
          grid-template-columns:
            repeat(
              2,
              minmax(0, 1fr)
            );
          gap: 14px;
          margin-top: 24px;
        }

        .recovery-upload {
          display: grid;
          gap: 10px;
          padding: 20px;
          border: 1px dashed
            rgba(
              214,
              161,
              58,
              0.38
            );
          border-radius: 20px;
          background: rgba(
            214,
            161,
            58,
            0.05
          );
        }

        .recovery-upload span {
          color: #f0b94a;
          font-size: 12px;
          font-weight: 850;
        }

        .recovery-upload input {
          width: 100%;
          color: rgba(
            247,
            244,
            235,
            0.78
          );
        }

        .recovery-upload small {
          color: rgba(
            247,
            244,
            235,
            0.54
          );
          overflow-wrap: anywhere;
        }

        .recovery-button {
          width: 100%;
          min-height: 54px;
          margin-top: 18px;
          border: 0;
          border-radius: 16px;
          cursor: pointer;
          font-weight: 900;
        }

        .recovery-button:disabled {
          cursor: not-allowed;
          opacity: 0.42;
        }

        .recovery-button--validate {
          color: #171d1f;
          background: #f0b94a;
        }

        .recovery-button--restore {
          color: #171d1f;
          background:
            linear-gradient(
              135deg,
              #ffcf5a,
              #d6a13a
            );
        }

        .recovery-results,
        .recovery-inspection {
          display: grid;
          grid-template-columns:
            repeat(
              3,
              minmax(0, 1fr)
            );
          overflow: hidden;
        }

        .recovery-results article,
        .recovery-inspection div {
          padding: 18px;
          border-right: 1px solid
            rgba(
              255,
              255,
              255,
              0.06
            );
          border-bottom: 1px solid
            rgba(
              255,
              255,
              255,
              0.06
            );
        }

        .recovery-results strong,
        .recovery-inspection strong {
          display: block;
          margin-top: 8px;
          color: #f0b94a;
          font-size: 28px;
        }

        .recovery-results small {
          display: block;
          margin-top: 4px;
          color: rgba(
            247,
            244,
            235,
            0.48
          );
        }

        .recovery-alert {
          margin-top: 18px;
          padding: 16px 18px;
          border-radius: 16px;
          line-height: 1.6;
        }

        .recovery-alert--error {
          border: 1px solid
            rgba(
              255,
              102,
              102,
              0.3
            );
          background: rgba(
            255,
            102,
            102,
            0.08
          );
          color: #ffd6d6;
        }

        .recovery-ready {
          padding: 20px;
          border-color: rgba(
            214,
            161,
            58,
            0.34
          );
        }

        .recovery-ready > strong {
          color: #f0b94a;
          font-size: 18px;
        }

        .recovery-ready p,
        .recovery-safety p {
          margin: 8px 0 0;
          color: rgba(
            247,
            244,
            235,
            0.64
          );
          line-height: 1.65;
        }

        .recovery-confirm {
          display: flex;
          gap: 10px;
          align-items: flex-start;
          margin-top: 18px;
          color: rgba(
            247,
            244,
            235,
            0.8
          );
          font-size: 13px;
          line-height: 1.5;
        }

        .recovery-confirm input {
          margin-top: 3px;
        }

        .recovery-status {
          padding: 16px 18px;
          color: #f7e2a2;
          line-height: 1.6;
        }

        .recovery-safety {
          padding: 18px;
        }

        .recovery-safety strong {
          color: #f0b94a;
        }

        @media (
          max-width: 760px
        ) {
          .recovery-page {
            padding:
              72px 12px
              40px;
          }

          .recovery-grid,
          .recovery-results,
          .recovery-inspection {
            grid-template-columns:
              1fr;
          }
        }
      `}</style>
    </main>
  );
}