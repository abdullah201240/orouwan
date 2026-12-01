require('dotenv').config();
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('./dist/generated/prisma/client');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding default banner...');

  const banner = await prisma.banner.upsert({
    where: { id: 'banner-spring-26' },
    update: {},
    create: {
      id: 'banner-spring-26',
      type: 'hero',
      title: 'COLLECTION IS LIVE',
      subtitle: 'SPRING\'26',
      description: 'Discover our latest Spring 2026 collection',
      image: '/hero.avif',
      primaryLink: '/collections/spring26',
      primaryLabel: 'Shop Spring\'26',
      secondaryLink: '/collections/all',
      secondaryLabel: 'View All',
      status: 'active',
      sortOrder: 0,
    },
  });

  console.log('✅ Hero Banner created/updated:', banner.title);

  // Create top banner marquee items
  const topBanner1 = await prisma.banner.upsert({
    where: { id: 'top-banner-new-collection' },
    update: {},
    create: {
      id: 'top-banner-new-collection',
      type: 'top',
      title: 'NEW COLLECTION',
      subtitle: 'NEW ARRIVALS',
      primaryLink: '/collections/new-arrivals',
      primaryLabel: 'SHOP NOW',
      status: 'active',
      sortOrder: 0,
    },
  });

  console.log('✅ Top Banner 1 created/updated:', topBanner1.title);

  const topBanner2 = await prisma.banner.upsert({
    where: { id: 'top-banner-brand' },
    update: {},
    create: {
      id: 'top-banner-brand',
      type: 'top',
      title: 'OROUWAN',
      subtitle: 'PREMIUM STREETWEAR',
      primaryLink: '/',
      primaryLabel: 'EXPLORE',
      status: 'active',
      sortOrder: 1,
    },
  });

  console.log('✅ Top Banner 2 created/updated:', topBanner2.title);

  const topBanner3 = await prisma.banner.upsert({
    where: { id: 'top-banner-free-shipping' },
    update: {},
    create: {
      id: 'top-banner-free-shipping',
      type: 'top',
      title: 'FREE SHIPPING',
      subtitle: 'ORDERS OVER ৳3000',
      primaryLink: '/collections/all',
      primaryLabel: 'SHOP NOW',
      status: 'active',
      sortOrder: 2,
    },
  });

  console.log('✅ Top Banner 3 created/updated:', topBanner3.title);
  console.log('\n✅ Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
