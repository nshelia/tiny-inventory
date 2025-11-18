import { ensureDatabase } from '../db';
import { seedDatabase } from '../db/seed';

const run = async () => {
  await ensureDatabase();
  await seedDatabase();
  console.info('✅ Seed data inserted');
};

run().catch((error) => {
  console.error('❌ Failed to seed database', error);
  process.exit(1);
});


