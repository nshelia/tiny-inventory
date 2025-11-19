import { count } from 'drizzle-orm';

import { db } from './index';
import { products, stores, storeProducts } from './schema';

const formatPrice = (value: number) => value.toFixed(2);

export const seedDatabase = async () => {
  const storeCountResult = await db.select({ value: count() }).from(stores);
  const storeCount = Number(storeCountResult[0]?.value ?? 0);

  if (storeCount > 0) {
    return;
  }

  // Insert stores
  const insertedStores = await db
    .insert(stores)
    .values([
      { name: 'Downtown Market', location: 'San Francisco, CA' },
      { name: 'Seaside Electronics', location: 'San Diego, CA' },
      { name: 'Mountain Outfitters', location: 'Denver, CO' }
    ])
    .returning();

  const [market, electronics, outfitters] = insertedStores;

  if (!market || !electronics || !outfitters) {
    throw new Error('Failed to insert seed stores');
  }

  // Generate a large variety of products
  const productTemplates: Array<{
    base: string;
    category: 'grocery' | 'electronics' | 'apparel' | 'home' | 'other';
    priceRange: [number, number];
  }> = [
    // Grocery items
    { base: 'Organic Apples', category: 'grocery', priceRange: [5, 15] },
    { base: 'Fresh Bananas', category: 'grocery', priceRange: [3, 8] },
    { base: 'Whole Grain Bread', category: 'grocery', priceRange: [4, 10] },
    { base: 'Free Range Eggs', category: 'grocery', priceRange: [5, 12] },
    { base: 'Greek Yogurt', category: 'grocery', priceRange: [4, 9] },
    { base: 'Cold Brew Coffee', category: 'grocery', priceRange: [8, 15] },
    { base: 'Orange Juice', category: 'grocery', priceRange: [5, 10] },
    { base: 'Almond Milk', category: 'grocery', priceRange: [6, 12] },
    { base: 'Pasta', category: 'grocery', priceRange: [3, 8] },
    { base: 'Olive Oil', category: 'grocery', priceRange: [10, 25] },
    { base: 'Tomato Sauce', category: 'grocery', priceRange: [4, 10] },
    { base: 'Chicken Breast', category: 'grocery', priceRange: [8, 18] },
    { base: 'Ground Beef', category: 'grocery', priceRange: [7, 16] },
    { base: 'Salmon Fillet', category: 'grocery', priceRange: [12, 28] },
    { base: 'Cheddar Cheese', category: 'grocery', priceRange: [6, 14] },
    { base: 'Fresh Spinach', category: 'grocery', priceRange: [4, 9] },
    { base: 'Cherry Tomatoes', category: 'grocery', priceRange: [5, 11] },
    { base: 'Avocados', category: 'grocery', priceRange: [6, 13] },
    { base: 'Organic Honey', category: 'grocery', priceRange: [8, 18] },
    { base: 'Granola', category: 'grocery', priceRange: [5, 12] },
    
    // Electronics
    { base: 'Wireless Mouse', category: 'electronics', priceRange: [15, 50] },
    { base: 'Mechanical Keyboard', category: 'electronics', priceRange: [80, 200] },
    { base: 'USB-C Cable', category: 'electronics', priceRange: [10, 30] },
    { base: 'Noise Cancelling Headphones', category: 'electronics', priceRange: [150, 400] },
    { base: 'Wireless Earbuds', category: 'electronics', priceRange: [50, 250] },
    { base: '4K Action Camera', category: 'electronics', priceRange: [200, 500] },
    { base: 'Smart Watch', category: 'electronics', priceRange: [200, 600] },
    { base: 'Portable Charger', category: 'electronics', priceRange: [20, 80] },
    { base: 'Phone Case', category: 'electronics', priceRange: [15, 50] },
    { base: 'Screen Protector', category: 'electronics', priceRange: [10, 30] },
    { base: 'Bluetooth Speaker', category: 'electronics', priceRange: [40, 200] },
    { base: 'Gaming Mouse Pad', category: 'electronics', priceRange: [15, 60] },
    { base: 'Webcam', category: 'electronics', priceRange: [50, 180] },
    { base: 'Microphone', category: 'electronics', priceRange: [60, 300] },
    { base: 'Monitor Stand', category: 'electronics', priceRange: [30, 120] },
    
    // Home goods
    { base: 'Chef Knife Set', category: 'home', priceRange: [40, 200] },
    { base: 'Cutting Board', category: 'home', priceRange: [15, 60] },
    { base: 'Mixing Bowls', category: 'home', priceRange: [20, 80] },
    { base: 'Smart Light Bulb', category: 'home', priceRange: [15, 50] },
    { base: 'Throw Pillow', category: 'home', priceRange: [15, 45] },
    { base: 'Candle Set', category: 'home', priceRange: [20, 60] },
    { base: 'Picture Frame', category: 'home', priceRange: [10, 40] },
    { base: 'Area Rug', category: 'home', priceRange: [50, 300] },
    { base: 'Table Lamp', category: 'home', priceRange: [30, 150] },
    { base: 'Wall Clock', category: 'home', priceRange: [20, 100] },
    { base: 'Coffee Maker', category: 'home', priceRange: [50, 300] },
    { base: 'Blender', category: 'home', priceRange: [40, 250] },
    { base: 'Toaster', category: 'home', priceRange: [25, 120] },
    { base: 'Bedding Set', category: 'home', priceRange: [60, 250] },
    { base: 'Bath Towel Set', category: 'home', priceRange: [30, 120] },
    
    // Apparel
    { base: 'Running Shoes', category: 'apparel', priceRange: [60, 200] },
    { base: 'Casual Sneakers', category: 'apparel', priceRange: [50, 150] },
    { base: 'Winter Jacket', category: 'apparel', priceRange: [80, 300] },
    { base: 'Rain Jacket', category: 'apparel', priceRange: [50, 180] },
    { base: 'Hoodie', category: 'apparel', priceRange: [30, 100] },
    { base: 'T-Shirt', category: 'apparel', priceRange: [15, 50] },
    { base: 'Jeans', category: 'apparel', priceRange: [40, 150] },
    { base: 'Dress Shirt', category: 'apparel', priceRange: [35, 120] },
    { base: 'Sweater', category: 'apparel', priceRange: [40, 150] },
    { base: 'Baseball Cap', category: 'apparel', priceRange: [20, 60] },
    { base: 'Backpack', category: 'apparel', priceRange: [40, 180] },
    { base: 'Gym Shorts', category: 'apparel', priceRange: [20, 70] },
    { base: 'Socks', category: 'apparel', priceRange: [10, 30] },
    { base: 'Belt', category: 'apparel', priceRange: [20, 80] },
    { base: 'Sunglasses', category: 'apparel', priceRange: [30, 200] },
    
    // Other
    { base: 'Yoga Mat', category: 'other', priceRange: [20, 80] },
    { base: 'Dumbbell Set', category: 'other', priceRange: [30, 200] },
    { base: 'Water Bottle', category: 'other', priceRange: [15, 50] },
    { base: 'Notebook', category: 'other', priceRange: [5, 25] },
    { base: 'Pen Set', category: 'other', priceRange: [10, 40] },
    { base: 'Desk Organizer', category: 'other', priceRange: [15, 60] },
    { base: 'Plant Pot', category: 'other', priceRange: [10, 50] },
    { base: 'Camping Tent', category: 'other', priceRange: [100, 500] },
    { base: 'Sleeping Bag', category: 'other', priceRange: [50, 250] },
    { base: 'Hiking Poles', category: 'other', priceRange: [30, 150] },
  ];

  // Generate product names with variations
  const productsToInsert: Array<{
    name: string;
    category: 'grocery' | 'electronics' | 'apparel' | 'home' | 'other';
    price: string;
  }> = [];

  const sizes = ['Small', 'Medium', 'Large', 'XL'];
  const variants = ['Classic', 'Premium', 'Pro', 'Deluxe', 'Standard', 'Essential'];
  
  productTemplates.forEach((template) => {
    // Create 3-4 variations of each product
    const numVariations = Math.floor(Math.random() * 2) + 3;
    
    for (let i = 0; i < numVariations; i++) {
      let name = template.base;
      
      // Add variation suffix
      if (template.category === 'apparel' && Math.random() > 0.5) {
        name = `${name} - ${sizes[Math.floor(Math.random() * sizes.length)]}`;
      } else if (Math.random() > 0.6) {
        name = `${variants[Math.floor(Math.random() * variants.length)]} ${name}`;
      }
      
      // Add pack size for some grocery items
      if (template.category === 'grocery' && Math.random() > 0.7) {
        const packSize = [2, 4, 6, 12][Math.floor(Math.random() * 4)];
        name = `${name} (${packSize}-pack)`;
      }
      
      // Random price within range
      const price = template.priceRange[0] + 
        Math.random() * (template.priceRange[1] - template.priceRange[0]);
      
      productsToInsert.push({
        name,
        category: template.category,
        price: formatPrice(price)
      });
    }
  });

  // Insert all products
  console.log(`Inserting ${productsToInsert.length} products...`);
  const insertedProducts = await db.insert(products).values(productsToInsert).returning();

  console.log(`Inserted ${insertedProducts.length} products`);

  // Link products to stores - ensure each store gets at least 50 products
  const storeProductLinks: Array<{
    storeId: number;
    productId: number;
    quantity: number;
  }> = [];

  // Distribute products to stores
  const productsPerStore = 60; // Give each store 60 products
  
  [market, electronics, outfitters].forEach((store) => {
    // Get products that match the store type
    let relevantProducts = [...insertedProducts];
    
    if (store.id === market.id) {
      // Downtown Market prefers grocery and home items
      relevantProducts.sort((a, b) => {
        const aScore = (a.category === 'grocery' ? 2 : a.category === 'home' ? 1 : 0);
        const bScore = (b.category === 'grocery' ? 2 : b.category === 'home' ? 1 : 0);
        return bScore - aScore;
      });
    } else if (store.id === electronics.id) {
      // Seaside Electronics prefers electronics
      relevantProducts.sort((a, b) => {
        const aScore = (a.category === 'electronics' ? 2 : 0);
        const bScore = (b.category === 'electronics' ? 2 : 0);
        return bScore - aScore;
      });
    } else {
      // Mountain Outfitters prefers apparel and other (outdoor gear)
      relevantProducts.sort((a, b) => {
        const aScore = (a.category === 'apparel' ? 2 : a.category === 'other' ? 1 : 0);
        const bScore = (b.category === 'apparel' ? 2 : b.category === 'other' ? 1 : 0);
        return bScore - aScore;
      });
    }
    
    // Take the first productsPerStore products for this store
    relevantProducts.slice(0, productsPerStore).forEach((product) => {
      const quantity = Math.floor(Math.random() * 100) + 10; // 10-110 items
      storeProductLinks.push({
        storeId: store.id,
        productId: product.id,
        quantity
      });
    });
  });

  // Insert all store-product links
  console.log(`Linking ${storeProductLinks.length} product-store relationships...`);
  await db.insert(storeProducts).values(storeProductLinks);

  console.log('Database seeded successfully!');
  console.log(`Created ${insertedStores.length} stores and ${insertedProducts.length} products`);
  console.log(`Created ${storeProductLinks.length} store-product relationships`);
};



