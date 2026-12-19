export type MenuCategory = "Burgers" | "Chicken" | "Sides" | "Drinks";

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: MenuCategory;
  image: string;
  badge?: string;
};

export const menu: MenuItem[] = [
  {
    id: "classic-smash",
    name: "The Classic Smash",
    description: "Double smashed beef, American cheese, pickles, house sauce.",
    price: 12.5,
    category: "Burgers",
    image: "photo-1568901346375-23c9450c58cd",
    badge: "Bestseller",
  },
  {
    id: "hot-honey",
    name: "Hot Honey Bird",
    description: "Crispy chicken, hot honey, slaw, dill pickles, soft bun.",
    price: 13.5,
    category: "Chicken",
    image: "photo-1606755962773-d324e0a13086",
    badge: "A little spicy",
  },
  {
    id: "double-trouble",
    name: "Double Trouble",
    description: "Two juicy patties, double cheddar, grilled onion, McEat sauce.",
    price: 15,
    category: "Burgers",
    image: "photo-1553979459-d2229ba7433a",
  },
  {
    id: "crispy-club",
    name: "Crispy Chicken Club",
    description: "Golden chicken, bacon, lettuce, tomato, pepper mayo.",
    price: 13,
    category: "Chicken",
    image: "photo-1606755962773-d324e0a13086",
  },
  {
    id: "mushroom-melt",
    name: "Mushroom Melt",
    description: "Smash patty, Swiss cheese, buttery mushrooms, garlic aioli.",
    price: 14,
    category: "Burgers",
    image: "photo-1571091718767-18b5b1457add",
    badge: "Fan favorite",
  },
  {
    id: "loaded-fries",
    name: "Fully Loaded Fries",
    description: "Crispy fries, cheese sauce, pickled jalapeño, green onion.",
    price: 8,
    category: "Sides",
    image: "photo-1573080496219-bb080dd4f877",
  },
  {
    id: "nashville-bites",
    name: "Nashville Tenders",
    description: "Three crunchy tenders, Nashville spice, ranch for dipping.",
    price: 11,
    category: "Chicken",
    image: "photo-1562967914-608f82629710",
    badge: "A little spicy",
  },
  {
    id: "onion-rings",
    name: "Golden Onion Rings",
    description: "Thick-cut, hand-battered onion rings with comeback sauce.",
    price: 7,
    category: "Sides",
    image: "photo-1639024471283-03518883512d",
  },
  {
    id: "veggie-stack",
    name: "The Green Stack",
    description: "Crispy veggie patty, avocado, lettuce, tomato, herb mayo.",
    price: 12,
    category: "Burgers",
    image: "photo-1520072959219-c595dc870360",
  },
  {
    id: "classic-shake",
    name: "Vanilla Bean Shake",
    description: "Real vanilla bean, hand-spun thick, topped with whipped cream.",
    price: 6.5,
    category: "Drinks",
    image: "photo-1572490122747-3968b75cc699",
  },
  {
    id: "lemonade",
    name: "Fresh Squeezed Lemonade",
    description: "Bright lemon, a little sweetness, made fresh every day.",
    price: 4.5,
    category: "Drinks",
    image: "photo-1513558161293-cdaf765edfd7",
  },
  {
    id: "chocolate-shake",
    name: "Chocolate Malt",
    description: "Rich chocolate, old-school malt, blended until dreamy.",
    price: 6.5,
    category: "Drinks",
    image: "photo-1577805947697-89e18249d767",
  },
];

export const categories = ["All", "Burgers", "Chicken", "Sides", "Drinks"] as const;
