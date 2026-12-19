import { iRecipeToRecipe } from "../../../lib/adapters/recipe-adapter";
import { IRecipe, Unit } from "../../../core/types/recipes";

function makeRecipe(servings?: number): IRecipe {
  return {
    uuid: "recipe-1",
    name: "Test Recipe",
    description: "A recipe",
    images: [],
    components: [
      {
        name: "Main",
        uuid: "component-1",
        servings,
        ingredients: [
          { name: "Flour", quantity: { unit: Unit.GRAM, value: 200 } },
          { name: "Eggs", quantity: { unit: Unit.NUMBER, value: 2 } },
        ],
        instructions: [{ text: "Mix it all together." }],
      },
    ],
  };
}

describe("iRecipeToRecipe servings scaling", () => {
  it("shows no servings info when the recipe has no servings", () => {
    const recipe = iRecipeToRecipe(makeRecipe(undefined));
    expect(recipe.servings).toBe("");
    expect(recipe.baseServings).toBeUndefined();
    expect(recipe.parts[0].ingredients[0].amount).toBe("200");
  });

  it("defaults to the base servings when no override is given", () => {
    const recipe = iRecipeToRecipe(makeRecipe(4));
    expect(recipe.servings).toBe("4 servings");
    expect(recipe.baseServings).toBe(4);
    expect(recipe.parts[0].ingredients[0].amount).toBe("200");
    expect(recipe.parts[0].ingredients[1].amount).toBe("2");
  });

  it("uses singular wording for one serving", () => {
    const recipe = iRecipeToRecipe(makeRecipe(1));
    expect(recipe.servings).toBe("1 serving");
  });

  it("scales ingredient quantities proportionally to the servings override", () => {
    const recipe = iRecipeToRecipe(makeRecipe(4), undefined, 8);
    expect(recipe.servings).toBe("8 servings");
    expect(recipe.parts[0].ingredients[0].amount).toBe("400");
    expect(recipe.parts[0].ingredients[1].amount).toBe("4");
  });

  it("scales down and rounds fractional amounts", () => {
    const recipe = iRecipeToRecipe(makeRecipe(4), undefined, 3);
    expect(recipe.servings).toBe("3 servings");
    expect(recipe.parts[0].ingredients[0].amount).toBe("150");
  });
});

describe("iRecipeToRecipe macros", () => {
  it("has no macros when no component has them", () => {
    expect(iRecipeToRecipe(makeRecipe(2)).macrosPerServing).toBeUndefined();
  });

  it("sums per-serving macros across components", () => {
    const base = makeRecipe(2);
    const recipe = iRecipeToRecipe({
      ...base,
      components: [
        {
          ...base.components[0],
          macros: { calories: 400, protein: 30, carbohydrates: 40, fat: 12, fibre: 5 },
        },
        {
          ...base.components[0],
          uuid: "component-2",
          name: "Sauce",
          macros: { calories: 120, protein: 2, carbohydrates: 8, fat: 9, fibre: 1 },
        },
      ],
    });

    expect(recipe.macrosPerServing).toEqual({
      calories: 520,
      protein: 32,
      carbohydrates: 48,
      fat: 21,
      fibre: 6,
    });
  });
});

describe("iRecipeToRecipe instruction ingredients", () => {
  function recipeWithSteps(instructions: IRecipe["components"][0]["instructions"]): IRecipe {
    const base = makeRecipe(2);
    return {
      ...base,
      components: [
        {
          ...base.components[0],
          ingredients: [
            { name: "Red pepper", quantity: { unit: Unit.NUMBER, value: 2 } },
            { name: "Olive oil", quantity: { unit: Unit.TABLESPOON, value: 1 } },
            { name: "Tomatoes", quantity: { unit: Unit.GRAM, value: 400 } },
            { name: "Salt", quantity: { unit: Unit.NO_UNIT } },
          ],
          instructions,
        },
      ],
    };
  }

  it("uses the ingredients listed on the instruction, scaled to the servings", () => {
    const recipe = iRecipeToRecipe(
      recipeWithSteps([{ text: "Fry the veg.", ingredients: ["Red pepper", "olive oil"] }]),
      undefined,
      4
    );

    expect(recipe.parts[0].instructions[0]).toEqual({
      text: "Fry the veg.",
      ingredients: [
        { name: "Red pepper", amount: "4" },
        { name: "Olive oil", amount: "2", unit: "tbsp" },
      ],
    });
  });

  it("falls back to matching ingredient names in the text", () => {
    const recipe = iRecipeToRecipe(
      recipeWithSteps([
        { text: "Heat the oil, then add the peppers and a tomato." },
        { text: "Season with salt." },
      ])
    );

    expect(recipe.parts[0].instructions[0].ingredients.map((i) => i.name)).toEqual([
      "Red pepper",
      "Olive oil",
      "Tomatoes",
    ]);
    // Ingredients without a quantity are not shown
    expect(recipe.parts[0].instructions[1].ingredients).toEqual([]);
  });
});
