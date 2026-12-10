export const recipeCompletionFields = [
  'courseCategory', 'cuisine', 'prepTime', 'cookTime', 'batchYield',
  'portionYield', 'servingSize', 'shelfLife', 'calories', 'allergens',
  'level', 'chefNote', 'preparation', 'cookingProcedure', 'plating',
  'serviceNotes',
] as const;

type Field = typeof recipeCompletionFields[number];
export type RecipeCompletion = Partial<
  Record<Exclude<Field, 'portionYield'>, string> & { portionYield: number }
>;

export function parseRecipeCommand(command: string) {
  return /^COMPLETE\s+RECIPE\s+([a-z0-9][a-z0-9_-]{0,63})$/i
    .exec(command.trim())?.[1].toUpperCase();
}

export function isRecipeFieldBlank(field: Field, value: unknown) {
  if (field === 'portionYield') return value == null || value === '' || value === 0;
  return value == null || (typeof value === 'string' && !value.trim());
}

export function recipeCompletionPatch(
  recipe: Partial<Record<Field, unknown>>,
  suggestions: unknown,
): RecipeCompletion {
  if (!suggestions || typeof suggestions !== 'object' || Array.isArray(suggestions)) return {};
  const values = suggestions as Record<string, unknown>;
  const patch: RecipeCompletion = {};
  for (const field of recipeCompletionFields) {
    if (!isRecipeFieldBlank(field, recipe[field])) continue;
    const value = values[field];
    if (field === 'portionYield') {
      if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) {
        patch[field] = value;
      }
    } else if (typeof value === 'string' && value.trim() && value.length <= 12000) {
      patch[field] = value.trim();
    }
  }
  return patch;
}
