import { IRecipe, IRecipeComponent, Unit } from "../../core/types/recipes";
import type { Recipe, RecipePart, Ingredient, Instruction, Macros } from "../recipe-data";
import type { IInstruction } from "../../core/types/recipes";

function unitToString(unit: Unit): string | undefined {
  switch (unit) {
    case Unit.NO_UNIT:
      return undefined;
    case Unit.NUMBER:
      return undefined;
    case Unit.MILLILITER:
      return "mL";
    case Unit.LITER:
      return "L";
    case Unit.GRAM:
      return "g";
    case Unit.KILOGRAM:
      return "kg";
    case Unit.CUP:
      return "cup";
    case Unit.TEASPOON:
      return "tsp";
    case Unit.TABLESPOON:
      return "tbsp";
    default:
      return unit;
  }
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Fallback for recipes saved before instructions listed their ingredients: match the
// full name or its last word (e.g. "Red pepper" matches "Add the peppers").
function mentionsIngredient(text: string, name: string): boolean {
  const words = name.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return false;
  const singular = (word: string) =>
    word.endsWith("oes") ? word.slice(0, -2) : word.replace(/([^su])s$/, "$1");
  const candidates = [words.join(" "), words[words.length - 1]]
    .map(singular)
    .filter((candidate) => candidate.length >= 3);
  return candidates.some((candidate) =>
    new RegExp(`\\b${escapeRegExp(candidate)}(e?s)?\\b`, "i").test(text)
  );
}

function instructionIngredients(
  instruction: IInstruction,
  ingredients: Ingredient[]
): Ingredient[] {
  const withAmounts = ingredients.filter((ing) => ing.amount);
  if (instruction.ingredients) {
    const names = new Set(instruction.ingredients.map((name) => name.toLowerCase()));
    return withAmounts.filter((ing) => names.has(ing.name.toLowerCase()));
  }
  return withAmounts.filter((ing) => mentionsIngredient(instruction.text, ing.name));
}

function componentToRecipePart(
  component: IRecipeComponent,
  scaleFactor: number
): RecipePart {
  const ingredients = component.ingredients.map((ing): Ingredient => {
    const rawValue = ing.quantity.value;
    const amount =
      rawValue !== undefined
        ? parseFloat((rawValue * scaleFactor).toFixed(2)).toString()
        : "";
    const unit = unitToString(ing.quantity.unit);
    return {
      name: ing.name,
      amount,
      ...(unit ? { unit } : {}),
    };
  });

  return {
    title: component.name || "Main",
    ingredients,
    instructions: component.instructions.map(
      (inst): Instruction => ({
        text: inst.text,
        ingredients: instructionIngredients(inst, ingredients),
      })
    ),
  };
}

function sumMacrosPerServing(components: IRecipeComponent[]): Macros | undefined {
  const withMacros = components.filter((component) => component.macros);
  if (withMacros.length === 0) return undefined;

  const total: Macros = { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fibre: 0 };
  for (const { macros } of withMacros) {
    for (const key of Object.keys(total) as (keyof Macros)[]) {
      total[key] += macros?.[key] ?? 0;
    }
  }
  return total;
}

export function iRecipeToRecipe(
  iRecipe: IRecipe,
  imageUrl?: string,
  servingsOverride?: number
): Recipe {
  const baseServings = iRecipe.components[0]?.servings;
  const servings = baseServings ? servingsOverride ?? baseServings : undefined;
  const scaleFactor = baseServings && servings ? servings / baseServings : 1;
  const servingsStr = servings
    ? `${servings} serving${servings === 1 ? "" : "s"}`
    : "";

  return {
    title: iRecipe.name || "Untitled Recipe",
    description: iRecipe.description || "",
    image: imageUrl || "/placeholder.svg",
    prepTime: "",
    cookTime: "",
    totalTime: "",
    servings: servingsStr,
    baseServings,
    tags: [],
    parts: iRecipe.components.map((component) =>
      componentToRecipePart(component, scaleFactor)
    ),
    macrosPerServing: sumMacrosPerServing(iRecipe.components),
  };
}
