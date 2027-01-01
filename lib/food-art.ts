// Picks a drawing for an ingredient name. Order matters: the first match wins,
// so "peanut butter" is a jar and "bell pepper" is not the pepper shaker.
// `size` is the drawing's height on a fridge shelf, relative to the tallest item.
const ART: [RegExp, string, number][] = [
  [/peanut butter|jam|jelly|honey|syrup|salsa|ketchup|mustard|mayo|sauce|pesto|pickle|kimchi|gochujang|miso|paste|curry|olives?\b(?! oil)|capers/, 'jar', 0.84],
  [/\b(stock|broth|beans?|chickpeas?|lentils?|canned|tinned|corn|coconut milk)\b/, 'can', 0.8],
  [/vinegar|\boil\b|wine/, 'oil', 1],
  [/scallion|spring onion|green onion|leek|chive|celery|asparagus|lemongrass/, 'scallions', 0.96],
  [/egg ?plant|aubergine/, 'tub', 0.6],
  [/\beggs?\b(?! noodle)/, 'eggs', 0.7],
  [/yogh?urt|sour cream|cream cheese|hummus|ricotta|cottage|leftover/, 'tub', 0.6],
  [/butter ?milk|\b(milk|cream|kefir|half and half)\b(?! cheese)/, 'milk', 1],
  [/cheese|cheddar|parmesan|mozzarella|feta|gouda|brie|halloumi|paneer/, 'cheese', 0.65],
  [/butternut|squash|pumpkin/, 'tub', 0.6],
  [/butter|margarine|ghee|tofu|tempeh/, 'butter', 0.6],
  [/(sweet|bell|red|green|yellow|orange) peppers?|capsicum|chil(l)?i|jalape|paprika pepper/, 'pepper', 0.76],
  [/pepper|salt|spice|seasoning|cumin|oregano|cinnamon|paprika|turmeric|powder|flakes/, 'salt-pepper', 0.66],
  [/mushroom|shiitake/, 'mushrooms', 0.72],
  [/broccoli|cauliflower/, 'broccoli', 0.82],
  [/spinach|lettuce|kale|cabbage|chard|arugula|rocket|greens|bok choy|salad|basil|parsley|cilantro|coriander|mint|herb|dill|thyme|rosemary|\bsage\b/, 'greens', 0.78],
  [/sweet potato|potato|yam|ginger|turnip|beet/, 'potatoes', 0.62],
  [/tomato/, 'tomatoes', 0.68],
  [/garlic/, 'garlic', 0.5],
  [/onion|shallot/, 'onion', 0.64],
  [/carrot|parsnip|radish/, 'carrots', 0.94],
  [/cucumber|zucchini|courgette/, 'cucumber', 0.5],
  [/avocado/, 'avocado', 0.66],
  [/lime/, 'lime', 0.5],
  [/lemon/, 'lemon', 0.52],
  [/orange|mandarin|clementine|grapefruit|peach|apricot|mango/, 'orange', 0.6],
  [/banana|plantain/, 'banana', 0.66],
  [/berr(y|ies)|grape|cherr/, 'berries', 0.62],
  [/\bapple|pear|plum/, 'apple', 0.64],
  [/chicken|turkey|duck/, 'chicken', 0.66],
  [/shrimp|prawn|crab|lobster/, 'shrimp', 0.66],
  [/fish|salmon|tuna|\bcod\b|trout|sardine|anchov|tilapia/, 'fish', 0.58],
  [/beef|steak|pork|bacon|\bham\b|sausage|lamb|mince|meat|salami|chorizo/, 'meat', 0.64],
  [/spaghetti|pasta|noodle|linguine|penne|macaroni|ramen|udon/, 'pasta', 0.96],
  [/bread|toast|bagel|\bbuns?\b|tortilla|pita|baguette|naan/, 'bread', 0.68],
  [/rice|flour|sugar|\boats?\b|quinoa|couscous|cereal|nuts?\b|almond|walnut|cashew|starch|baking|breadcrumb/, 'bag', 0.86],
  [/mixture|batter|dough|dressing/, 'bowl', 0.68],
];

export function foodArt(name: string): { src: string; size: number } {
  const lower = name.toLowerCase();
  const match = ART.find(([pattern]) => pattern.test(lower));
  return { src: `/food/${match ? match[1] : 'tub'}.svg`, size: match ? match[2] : 0.6 };
}
