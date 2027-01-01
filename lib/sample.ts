import type { RecipeContent } from './recipe';

export const SAMPLE_ID = 'sample';
export const SAMPLE_INGREDIENTS = ['Milk', 'Eggs', 'Scallions', 'Spinach', 'Cherry tomatoes', 'Cheddar', 'Lemon'];

/** Written by hand, so trying the sample costs nothing and never calls the AI. */
export const SAMPLE_RECIPE: RecipeContent = {
  title: 'Spinach, tomato and cheddar frittata',
  minutes: 25,
  servings: 4,
  difficulty: 2,
  ingredients: [
    { name: 'eggs', amount: 8, unit: '', note: '', source: 'fridge' },
    { name: 'milk', amount: 0.25, unit: 'cup', note: '', source: 'fridge' },
    { name: 'spinach', amount: 2, unit: 'cups', note: '', source: 'fridge' },
    { name: 'cherry tomatoes', amount: 1, unit: 'cup', note: 'halved', source: 'fridge' },
    { name: 'grated cheddar', amount: 0.75, unit: 'cup', note: '', source: 'fridge' },
    { name: 'scallions', amount: 3, unit: '', note: 'sliced', source: 'fridge' },
    { name: 'olive oil', amount: 1, unit: 'tbsp', note: '', source: 'cupboard' },
    { name: 'salt', amount: 0.5, unit: 'tsp', note: '', source: 'cupboard' },
    { name: 'black pepper', amount: null, unit: '', note: '', source: 'cupboard' },
  ],
  steps: [
    { label: 'Whisk', text: 'Heat the oven to 400°F. Whisk the eggs with the milk, salt and pepper.', timerSeconds: 0, uses: [0, 1, 7, 8] },
    { label: 'Scallions', text: 'Warm the oil in an ovenproof skillet over medium heat. Cook the scallions for 1 minute.', timerSeconds: 60, uses: [6, 5] },
    { label: 'Spinach', text: 'Add the spinach and stir until it wilts, about 2 minutes.', timerSeconds: 120, uses: [2] },
    { label: 'Eggs', text: 'Pour in the egg mixture. Scatter the tomatoes and cheddar on top. Leave it alone until the edges set, about 4 minutes.', timerSeconds: 240, uses: [3, 4] },
    { label: 'Bake', text: 'Bake until the center is just set, about 10 minutes. Rest for 2 minutes, then slice.', timerSeconds: 600, uses: [] },
  ],
  leftovers: ['Lemon'],
  leftoverTip: 'Squeeze it over a side salad.',
};
