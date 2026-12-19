import { Image } from "./general";

export enum Unit {
  NO_UNIT = "none",
  MILLILITER = "mL",
  LITER = "L",
  GRAM = "g",
  KILOGRAM = "kg",
  CUP = "cup",
  TEASPOON = "tsp",
  TABLESPOON = "tbsp",
  NUMBER = "quantity",
}

export type RecipeUuid = string;
export type ComponentUuid = string;
export type IngredientUuid = string;
export type IIngredientName = string;

export interface IInstruction {
  text: string;
  /**
   * Assumed false
   */
  optional?: boolean;
  ingredients?: string[];
}

export interface IQuantity {
  unit: Unit;
  value?: number;
}

export interface IRecipeIngredient {
  name: IIngredientName;
  quantity: IQuantity;
}

export interface IMacros {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fibre: number;
}

export interface IRecipeComponent {
  name: string;
  uuid: ComponentUuid;
  ingredients: IRecipeIngredient[];
  instructions: IInstruction[];
  storeable?: boolean;
  servings?: number;
  macros?: IMacros;
}

export interface IRecipe {
  uuid: RecipeUuid;
  name: string;
  description: string;
  images: Image[];
  components: IRecipeComponent[];
}

export type IRecipes = Map<RecipeUuid, IRecipe>