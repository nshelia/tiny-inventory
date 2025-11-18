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

  // Insert products (master product data)
  const insertedProducts = await db.insert(products).values([
    {
      name: 'Organic Apples (5 lb)',
      category: 'grocery',
      price: formatPrice(9.99)
    },
    {
      name: 'Cold Brew Coffee',
      category: 'grocery',
      price: formatPrice(4.99)
    },
    {
      name: 'Chef Knife Set',
      category: 'home',
      price: formatPrice(79.0)
    },
    {
      name: 'Noise Cancelling Headphones',
      category: 'electronics',
      price: formatPrice(199.99)
    },
    {
      name: '4K Action Camera',
      category: 'electronics',
      price: formatPrice(249.99)
    },
    {
      name: 'Smart Light Starter Kit',
      category: 'home',
      price: formatPrice(99.99)
    },
    {
      name: 'All-Weather Jacket',
      category: 'apparel',
      price: formatPrice(149.99)
    },
    {
      name: 'Trail Running Shoes',
      category: 'apparel',
      price: formatPrice(129.5)
    },
    {
      name: 'Compact Camp Stove',
      category: 'home',
      price: formatPrice(59.99)
    },
    {
      name: 'Wireless Mouse',
      category: 'electronics',
      price: formatPrice(29.99)
    },
    {
      name: 'Yoga Mat',
      category: 'other',
      price: formatPrice(39.99)
    }
  ]).returning();

  const [apples, coffee, knifeSet, headphones, camera, lightKit, jacket, shoes, stove, mouse, yogaMat] = insertedProducts;

  if (insertedProducts.length !== 11) {
    throw new Error('Failed to insert all seed products');
  }

  // Link products to stores with quantities (demonstrating many-to-many)
  await db.insert(storeProducts).values([
    // Downtown Market
    { storeId: market.id, productId: apples!.id, quantity: 120 },
    { storeId: market.id, productId: coffee!.id, quantity: 80 },
    { storeId: market.id, productId: knifeSet!.id, quantity: 25 },
    { storeId: market.id, productId: mouse!.id, quantity: 15 }, // Shared product

    // Seaside Electronics
    { storeId: electronics.id, productId: headphones!.id, quantity: 35 },
    { storeId: electronics.id, productId: camera!.id, quantity: 18 },
    { storeId: electronics.id, productId: lightKit!.id, quantity: 40 },
    { storeId: electronics.id, productId: mouse!.id, quantity: 50 }, // Shared product

    // Mountain Outfitters
    { storeId: outfitters.id, productId: jacket!.id, quantity: 27 },
    { storeId: outfitters.id, productId: shoes!.id, quantity: 32 },
    { storeId: outfitters.id, productId: stove!.id, quantity: 45 },
    { storeId: outfitters.id, productId: lightKit!.id, quantity: 20 }, // Shared product
    { storeId: outfitters.id, productId: yogaMat!.id, quantity: 60 }
  ]);

  console.log('Database seeded successfully!');
  console.log(`Created ${insertedStores.length} stores and ${insertedProducts.length} products`);
};



