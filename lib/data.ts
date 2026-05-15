// USDA / BBC Food lifecycle emission factors (kg CO₂e per kg of ingredient)
// Sources: BBC Food carbon cost articles, Our World in Data, Poore & Nemecek (2018)

interface EmissionFactor {
  name: string;
  keywords: string[];
  kgPerKg: number;
}

const emissionDatabase: EmissionFactor[] = [
  { name: "Beef (average)", keywords: ["beef", "steak", "ground beef", "hamburger", "mince"], kgPerKg: 27.0 },
  { name: "Lamb", keywords: ["lamb", "mutton"], kgPerKg: 23.0 },
  { name: "Cheese", keywords: ["cheese", "cheddar", "parmesan", "mozzarella", "gouda"], kgPerKg: 13.5 },
  { name: "Pork", keywords: ["pork", "bacon", "ham", "sausage"], kgPerKg: 7.0 },
  { name: "Chicken", keywords: ["chicken", "poultry", "turkey"], kgPerKg: 6.0 },
  { name: "Eggs", keywords: ["egg", "eggs"], kgPerKg: 4.5 },
  { name: "Rice", keywords: ["rice", "risotto", "jasmine", "basmati"], kgPerKg: 4.0 },
  { name: "Tofu", keywords: ["tofu", "tempeh"], kgPerKg: 3.0 },
  { name: "Milk", keywords: ["milk", "cream", "yogurt"], kgPerKg: 3.0 },
  { name: "Pasta", keywords: ["pasta", "spaghetti", "noodle", "macaroni"], kgPerKg: 1.8 },
  { name: "Bread", keywords: ["bread", "flour", "wheat"], kgPerKg: 1.5 },
  { name: "Potatoes", keywords: ["potato", "potatoes", "fries"], kgPerKg: 0.5 },
  { name: "Tomatoes", keywords: ["tomato", "tomatoes", "sauce"], kgPerKg: 1.5 },
  { name: "Onions", keywords: ["onion", "onions", "shallot"], kgPerKg: 0.5 },
  { name: "Carrots", keywords: ["carrot", "carrots"], kgPerKg: 0.4 },
  { name: "Broccoli", keywords: ["broccoli", "cabbage", "cauliflower"], kgPerKg: 0.5 },
  { name: "Apples", keywords: ["apple", "apples"], kgPerKg: 0.4 },
  { name: "Bananas", keywords: ["banana", "bananas"], kgPerKg: 0.5 },
  { name: "Olive oil", keywords: ["olive oil", "olive"], kgPerKg: 3.0 },
  { name: "Butter", keywords: ["butter"], kgPerKg: 9.0 },
  { name: "Sugar", keywords: ["sugar", "honey", "maple syrup"], kgPerKg: 1.5 },
  { name: "Coffee", keywords: ["coffee"], kgPerKg: 15.0 },
  { name: "Chocolate", keywords: ["chocolate", "cocoa"], kgPerKg: 19.0 },
  { name: "Beer", keywords: ["beer"], kgPerKg: 1.5 },
  { name: "Wine", keywords: ["wine"], kgPerKg: 1.5 },
  { name: "Fish (farmed)", keywords: ["fish", "salmon", "tuna", "cod"], kgPerKg: 5.0 },
  { name: "Shrimp", keywords: ["shrimp", "prawn"], kgPerKg: 12.0 },
  { name: "Nuts", keywords: ["almond", "walnut", "cashew", "nut", "peanut"], kgPerKg: 1.5 },
  { name: "Legumes", keywords: ["lentil", "bean", "chickpea", "pea"], kgPerKg: 0.8 },
  { name: "Mushrooms", keywords: ["mushroom"], kgPerKg: 0.5 },
  { name: "Garlic", keywords: ["garlic"], kgPerKg: 0.5 },
  { name: "Herbs & spices", keywords: ["basil", "oregano", "thyme", "rosemary", "parsley", "spice"], kgPerKg: 1.0 },
];

// Default fallback for unknown ingredients
const DEFAULT_EMISSION = 1.5;

// Parse a text ingredient list into { name, grams }[]
// Very simple parser: expects lines like "200g pasta" or "1 tbsp olive oil"
// Converts common volumes to approximate grams
interface ParsedIngredient {
  raw: string;
  grams: number;
}

export function parseIngredients(text: string): ParsedIngredient[] {
  const lines = text.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
  const results: ParsedIngredient[] = [];

  for (const line of lines) {
    // match number + unit + ingredient name
    const match = line.match(/^(\d+[\d.]*)\s*(kg|g|ml|l|tbsp|tsp|cup|cups|oz|lb|pound|pieces?|cloves?|slices?|leaves?)\s+(.+)$/i);
    if (!match) continue;

    let quantity = parseFloat(match[1]);
    const unit = match[2].toLowerCase();
    const name = match[3].trim();

    // convert to grams
    let grams = 0;
    if (unit === "kg") grams = quantity * 1000;
    else if (unit === "g") grams = quantity;
    else if (unit === "ml" || unit === "l") {
      // assume water density for simplicity
      grams = unit === "l" ? quantity * 1000 : quantity;
    } else if (unit === "tbsp") grams = quantity * 15;
    else if (unit === "tsp") grams = quantity * 5;
    else if (unit === "cup" || unit === "cups") grams = quantity * 240;
    else if (unit === "oz") grams = quantity * 28.35;
    else if (unit === "lb" || unit === "pound") grams = quantity * 453.6;
    else if (/piece|clove|slice|leaf/.test(unit)) {
      // approximate: 1 piece = 50g, 1 clove garlic = 5g, 1 slice = 20g, 1 leaf = 2g
      if (unit.includes("clove")) grams = quantity * 5;
      else if (unit.includes("slice")) grams = quantity * 20;
      else if (unit.includes("leaf")) grams = quantity * 2;
      else grams = quantity * 50;
    }

    if (grams > 0) {
      results.push({ raw: name, grams });
    }
  }

  // if no structured parse, try to extract any known ingredient keywords
  if (results.length === 0) {
    // fallback: just look for known keywords in the whole text
    for (const entry of emissionDatabase) {
      for (const kw of entry.keywords) {
        if (text.toLowerCase().includes(kw)) {
          // assume 100g of that ingredient
          results.push({ raw: entry.name, grams: 100 });
          break;
        }
      }
    }
  }

  return results;
}

function findEmissionFactor(name: string): number {
  const lower = name.toLowerCase();
  for (const entry of emissionDatabase) {
    for (const kw of entry.keywords) {
      if (lower.includes(kw)) return entry.kgPerKg;
    }
  }
  return DEFAULT_EMISSION;
}

export function estimateRecipeEmissions(
  ingredients: { raw: string; grams: number }[]
): { totalKg: number; breakdown: { name: string; kg: number }[] } {
  let totalKg = 0;
  const breakdown: { name: string; kg: number }[] = [];

  for (const ing of ingredients) {
    const factor = findEmissionFactor(ing.raw);
    const kg = (ing.grams / 1000) * factor;
    totalKg += kg;
    breakdown.push({ name: ing.raw, kg });
  }

  return { totalKg, breakdown };
}

// Average US passenger vehicle emits ~0.41 kg CO₂e per mile (EPA)
const KG_PER_MILE = 0.41;

export function milesEquivalent(kgCO2e: number): number {
  return kgCO2e / KG_PER_MILE;
}
// good enough
