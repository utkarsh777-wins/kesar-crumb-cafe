export type MenuCategory = "Bakes" | "Coffee" | "Chai" | "Savoury" | "Sweets";
export type Diet = "vegetarian" | "eggetarian" | "meat";

export type MenuItem = {
  id: string;
  name: string;
  price: number;
  category: MenuCategory;
  description: string;
  diet: Diet;
  tags: string[];
  allergens: string[];
  signature?: boolean;
};

export const CATEGORIES: MenuCategory[] = ["Bakes", "Coffee", "Chai", "Savoury", "Sweets"];

export const MENU: MenuItem[] = [
  {
    id: "saffron-crumb-bun",
    name: "Saffron Crumb Bun",
    price: 180,
    category: "Bakes",
    description: "Torn brioche, saffron butter crumb, a thread of kesar and a little salt.",
    diet: "vegetarian",
    tags: ["saffron", "signature", "sweet", "bun"],
    allergens: ["gluten", "dairy"],
    signature: true,
  },
  {
    id: "ghee-croissant",
    name: "Ghee Croissant",
    price: 220,
    category: "Bakes",
    description: "Laminated overnight with cultured butter and a last fold of ghee.",
    diet: "vegetarian",
    tags: ["butter", "ghee", "laminated"],
    allergens: ["gluten", "dairy"],
  },
  {
    id: "jaggery-morning-bun",
    name: "Jaggery Morning Bun",
    price: 190,
    category: "Bakes",
    description: "Soft bun glazed with jaggery and orange peel. Best before noon.",
    diet: "vegetarian",
    tags: ["jaggery", "sweet", "morning"],
    allergens: ["gluten", "dairy"],
  },
  {
    id: "pistachio-kouign",
    name: "Pistachio Kouign-amann",
    price: 260,
    category: "Bakes",
    description: "Caramelised layers, pistachio praline, flaky salt.",
    diet: "vegetarian",
    tags: ["nuts", "pistachio", "signature", "sweet"],
    allergens: ["gluten", "dairy", "nuts"],
    signature: true,
  },
  {
    id: "filter-coffee",
    name: "Church Street Filter",
    price: 120,
    category: "Coffee",
    description: "Peaberry decoction in a davara and tumbler. Milk if you want it, black if you don't.",
    diet: "vegetarian",
    tags: ["coffee", "filter", "vegan-option"],
    allergens: [],
    signature: true,
  },
  {
    id: "saffron-latte",
    name: "Saffron Latte",
    price: 210,
    category: "Coffee",
    description: "Espresso, hot milk, saffron warmed in a spoon of sugar.",
    diet: "vegetarian",
    tags: ["saffron", "coffee", "signature"],
    allergens: ["dairy"],
    signature: true,
  },
  {
    id: "cold-brew",
    name: "Black Jaggery Cold Brew",
    price: 200,
    category: "Coffee",
    description: "Steeped overnight, sweetened with jaggery syrup, served over one large ice.",
    diet: "vegetarian",
    tags: ["coffee", "jaggery", "cold", "vegan"],
    allergens: [],
  },
  {
    id: "cortado",
    name: "Cortado",
    price: 180,
    category: "Coffee",
    description: "Equal parts espresso and steamed milk. No syrup.",
    diet: "vegetarian",
    tags: ["coffee"],
    allergens: ["dairy"],
  },
  {
    id: "cutting-chai",
    name: "Cutting Chai",
    price: 60,
    category: "Chai",
    description: "Short glass, strong brew, ginger and a little milk.",
    diet: "vegetarian",
    tags: ["chai", "ginger", "signature"],
    allergens: ["dairy"],
    signature: true,
  },
  {
    id: "kahwa",
    name: "Kashmiri Kahwa",
    price: 160,
    category: "Chai",
    description: "Saffron, rose, and a strip of cinnamon. Nuts only if you ask.",
    diet: "vegetarian",
    tags: ["saffron", "tea", "vegan"],
    allergens: [],
  },
  {
    id: "masala-pot",
    name: "Masala Pot for Two",
    price: 140,
    category: "Chai",
    description: "A small pot of ginger-cardamom chai, enough for two short cups.",
    diet: "vegetarian",
    tags: ["chai", "ginger", "share"],
    allergens: ["dairy"],
  },
  {
    id: "chilli-cheese",
    name: "Chilli Cheese Toast",
    price: 240,
    category: "Savoury",
    description: "Thick milk bread, green chilli, and a cheese that browns. Onion can be left off.",
    diet: "vegetarian",
    tags: ["spicy", "cheese", "toast"],
    allergens: ["gluten", "dairy"],
  },
  {
    id: "keema-puff",
    name: "Keema Puff",
    price: 220,
    category: "Savoury",
    description: "Mutton keema, peas, and a peppery gravy inside a puff pastry shell.",
    diet: "meat",
    tags: ["mutton", "spicy", "puff"],
    allergens: ["gluten", "dairy"],
  },
  {
    id: "kasundi-sandwich",
    name: "Tomato Kasundi Sandwich",
    price: 230,
    category: "Savoury",
    description: "Ripe tomato, kasundi, and herbs. Ask for it without onion and garlic.",
    diet: "vegetarian",
    tags: ["tomato", "mustard", "sandwich"],
    allergens: ["gluten", "mustard"],
  },
  {
    id: "egg-bun",
    name: "Malabar Egg Bun",
    price: 210,
    category: "Savoury",
    description: "A soft bun, peppered egg, and curry leaf. Not vegetarian.",
    diet: "eggetarian",
    tags: ["egg", "pepper"],
    allergens: ["gluten", "egg", "dairy"],
  },
  {
    id: "kesari",
    name: "Kesari Rava Bowl",
    price: 170,
    category: "Sweets",
    description: "Warm semolina, saffron, ghee, and a few cashews on the side so you can skip them.",
    diet: "vegetarian",
    tags: ["saffron", "sweet", "signature"],
    allergens: ["gluten", "dairy", "nuts"],
    signature: true,
  },
  {
    id: "date-walnut",
    name: "Date & Walnut Slice",
    price: 200,
    category: "Sweets",
    description: "A dense slice of dates, walnut, and brown butter.",
    diet: "vegetarian",
    tags: ["nuts", "walnut", "sweet"],
    allergens: ["gluten", "dairy", "nuts"],
  },
  {
    id: "kulfi-affogato",
    name: "Kulfi Affogato",
    price: 250,
    category: "Sweets",
    description: "Malai kulfi with a shot of hot espresso poured over it at the table.",
    diet: "vegetarian",
    tags: ["coffee", "sweet", "cold"],
    allergens: ["dairy", "nuts"],
  },
];

export function rupees(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function dietLabel(diet: Diet): string {
  if (diet === "vegetarian") return "Vegetarian";
  if (diet === "eggetarian") return "Contains egg";
  return "Contains mutton";
}
