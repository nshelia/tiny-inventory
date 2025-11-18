import { count } from 'drizzle-orm';

import { db } from './index';
import { products, stores } from './schema';

const formatPrice = (value: number) => value.toFixed(2);

export const seedDatabase = async () => {
  const storeCountResult = await db.select({ value: count() }).from(stores);
  const storeCount = Number(storeCountResult[0]?.value ?? 0);

  if (storeCount > 0) {
    return;
  }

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

  await db.insert(products).values([
    {
      storeId: market.id,
      name: 'Organic Apples (5 lb)',
      category: 'grocery',
      price: formatPrice(9.99),
      quantity: 120
    },
    {
      storeId: market.id,
      name: 'Cold Brew Coffee',
      category: 'grocery',
      price: formatPrice(4.99),
      quantity: 80
    },
    {
      storeId: market.id,
      name: 'Chef Knife Set',
      category: 'home',
      price: formatPrice(79.0),
      quantity: 25
    },
    {
      storeId: electronics.id,
      name: 'Noise Cancelling Headphones',
      category: 'electronics',
      price: formatPrice(199.99),
      quantity: 35
    },
    {
      storeId: electronics.id,
      name: '4K Action Camera',
      category: 'electronics',
      price: formatPrice(249.99),
      quantity: 18
    },
    {
      storeId: electronics.id,
      name: 'Smart Light Starter Kit',
      category: 'home',
      price: formatPrice(99.99),
      quantity: 40
    },
    {
      storeId: outfitters.id,
      name: 'All-Weather Jacket',
      category: 'apparel',
      price: formatPrice(149.99),
      quantity: 27
    },
    {
      storeId: outfitters.id,
      name: 'Trail Running Shoes',
      category: 'apparel',
      price: formatPrice(129.5),
      quantity: 32
    },
    {
      storeId: outfitters.id,
      name: 'Compact Camp Stove',
      category: 'home',
      price: formatPrice(59.99),
      quantity: 45
    }
  ]);
};



