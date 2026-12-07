export const PRODUCT_CATEGORIES = [
  {
    value: 'electronics',
    label: 'Electronics',
    icon: '📱',
    subcategories: [
      { value: 'phones', label: 'Phones & Smartphones' },
      { value: 'laptops', label: 'Laptops & Computers' },
      { value: 'tablets', label: 'Tablets & E-readers' },
      { value: 'audio', label: 'Audio & Headphones' },
      { value: 'cameras', label: 'Cameras & Photography' },
      { value: 'tv-home-theater', label: 'TV & Home Theater' },
      { value: 'electronics-accessories', label: 'Accessories' },
    ],
  },
  {
    value: 'clothing',
    label: 'Clothing',
    icon: '👕',
    subcategories: [
      { value: 'womens-clothing', label: "Women's Clothing" },
      { value: 'mens-clothing', label: "Men's Clothing" },
      { value: 'kids-clothing', label: "Kids' Clothing" },
      { value: 'shoes', label: 'Shoes' },
      { value: 'bags', label: 'Bags & Accessories' },
    ],
  },
  {
    value: 'home',
    label: 'Home & Garden',
    icon: '🏠',
    subcategories: [
      { value: 'furniture', label: 'Furniture' },
      { value: 'kitchen-dining', label: 'Kitchen & Dining' },
      { value: 'bedding-bath', label: 'Bedding & Bath' },
      { value: 'lighting', label: 'Lighting' },
      { value: 'home-decor', label: 'Home Decor' },
      { value: 'garden-outdoor', label: 'Garden & Outdoor' },
    ],
  },
  {
    value: 'sports',
    label: 'Sports',
    icon: '⚽',
    subcategories: [
      { value: 'fitness', label: 'Fitness & Exercise' },
      { value: 'outdoor-recreation', label: 'Outdoor Recreation' },
      { value: 'team-sports', label: 'Team Sports' },
      { value: 'sportswear', label: 'Sportswear' },
      { value: 'sports-equipment', label: 'Sports Equipment' },
    ],
  },
  {
    value: 'beauty',
    label: 'Beauty',
    icon: '💄',
    subcategories: [
      { value: 'skincare', label: 'Skincare' },
      { value: 'makeup', label: 'Makeup' },
      { value: 'hair-care', label: 'Hair Care' },
      { value: 'fragrance', label: 'Fragrance' },
      { value: 'personal-care', label: 'Personal Care' },
    ],
  },
  {
    value: 'books',
    label: 'Books',
    icon: '📚',
    subcategories: [
      { value: 'fiction', label: 'Fiction' },
      { value: 'non-fiction', label: 'Non-fiction' },
      { value: 'childrens-books', label: "Children's Books" },
      { value: 'educational-books', label: 'Educational' },
      { value: 'ebooks', label: 'E-books' },
    ],
  },
  {
    value: 'toys',
    label: 'Toys',
    icon: '🧸',
    subcategories: [
      { value: 'action-figures', label: 'Action Figures' },
      { value: 'dolls', label: 'Dolls' },
      { value: 'educational-toys', label: 'Educational Toys' },
      { value: 'games-puzzles', label: 'Games & Puzzles' },
      { value: 'outdoor-toys', label: 'Outdoor Toys' },
    ],
  },
  {
    value: 'automotive',
    label: 'Automotive',
    icon: '🚗',
    subcategories: [
      { value: 'car-accessories', label: 'Car Accessories' },
      { value: 'auto-parts', label: 'Auto Parts' },
      { value: 'automotive-tools', label: 'Tools & Equipment' },
      { value: 'motorcycle', label: 'Motorcycle' },
    ],
  },
  {
    value: 'gift-cards',
    label: 'Gift Cards',
    icon: '🎁',
    subcategories: [
      { value: 'gaming-gift-cards', label: 'Gaming' },
      { value: 'entertainment-gift-cards', label: 'Entertainment' },
      { value: 'shopping-gift-cards', label: 'Shopping' },
      { value: 'food-gift-cards', label: 'Food & Dining' },
      { value: 'travel-gift-cards', label: 'Travel' },
      { value: 'prepaid-gift-cards', label: 'Prepaid Cards' },
    ],
  },
  {
    value: 'other',
    label: 'Other',
    icon: '❓',
    subcategories: [],
  },
] as const;

export const CLOTHING_SIZES = [
  'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL',
  '28', '30', '32', '34', '36', '38', '40', '42', '44', '46',
  'One Size',
];

export function getProductCategoryLabel(value: string): string {
  const normalizedValue = value.toLowerCase();
  const category = PRODUCT_CATEGORIES.find(
    option => option.value === normalizedValue || option.label.toLowerCase() === normalizedValue
  );
  if (category) return category.label;

  for (const option of PRODUCT_CATEGORIES) {
    const subcategory = option.subcategories.find(item => item.value === normalizedValue);
    if (subcategory) return subcategory.label;
  }
  return value;
}

export function getProductCategoryValue(value: string): string {
  const normalizedValue = value.toLowerCase();
  const category = PRODUCT_CATEGORIES.find(
    option => option.value === normalizedValue || option.label.toLowerCase() === normalizedValue
  );
  if (category) return category.value;

  const parent = PRODUCT_CATEGORIES.find(option =>
    option.subcategories.some(item => item.value === normalizedValue)
  );
  return parent?.value || normalizedValue;
}

export function getProductFilterValue(value: string): string {
  const normalizedValue = value.toLowerCase();
  const category = PRODUCT_CATEGORIES.find(
    option => option.value === normalizedValue || option.label.toLowerCase() === normalizedValue
  );
  return category?.value || normalizedValue;
}

export function getProductSubcategoryLabel(categoryValue: string, subcategoryValue: string): string {
  const category = PRODUCT_CATEGORIES.find(option =>
    option.value === categoryValue.toLowerCase() || option.label.toLowerCase() === categoryValue.toLowerCase()
  );
  return category?.subcategories.find(item => item.value === subcategoryValue)?.label || subcategoryValue;
}
