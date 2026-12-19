export interface Ingredient {
  name: string
  amount: string
  unit?: string
}

export interface Instruction {
  text: string
  ingredients: Ingredient[]
}

export interface RecipePart {
  title: string
  ingredients: Ingredient[]
  instructions: Instruction[]
}

export interface Macros {
  calories: number
  protein: number
  carbohydrates: number
  fat: number
  fibre: number
}

export interface Recipe {
  title: string
  description: string
  image: string
  prepTime: string
  cookTime: string
  totalTime: string
  servings: string
  baseServings?: number
  difficulty?: "Easy" | "Medium" | "Hard"
  tags: string[]
  parts: RecipePart[]
  notes?: string[]
  macrosPerServing?: Macros
}
