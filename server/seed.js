require('dotenv').config();
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('./dist/generated/prisma/client');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding database...');

  const hashedPassword = await bcrypt.hash('employee123', 10);

  const departments = await Promise.all([
    prisma.department.upsert({
      where: { code: 'HR' },
      update: {},
      create: {
        name: 'Human Resources',
        code: 'HR',
        description: 'HR Department handling recruitment and employee relations',
      },
    }),
    prisma.department.upsert({
      where: { code: 'ENG' },
      update: {},
      create: {
        name: 'Engineering',
        code: 'ENG',
        description: 'Engineering and product development',
      },
    }),
    prisma.department.upsert({
      where: { code: 'SAL' },
      update: {},
      create: {
        name: 'Sales',
        code: 'SAL',
        description: 'Sales and business development',
      },
    }),
    prisma.department.upsert({
      where: { code: 'FIN' },
      update: {},
      create: {
        name: 'Finance',
        code: 'FIN',
        description: 'Finance and accounting',
      },
    }),
    prisma.department.upsert({
      where: { code: 'MKT' },
      update: {},
      create: {
        name: 'Marketing',
        code: 'MKT',
        description: 'Marketing and communications',
      },
    }),
  ]);

  console.log(`Created ${departments.length} departments`);

  const designations = await Promise.all([
    prisma.designation.upsert({
      where: { code: 'HR_MGR' },
      update: {},
      create: {
        title: 'HR Manager',
        code: 'HR_MGR',
        departmentId: departments[0].id,
        level: 'L3',
      },
    }),
    prisma.designation.upsert({
      where: { code: 'HR_SPEC' },
      update: {},
      create: {
        title: 'HR Specialist',
        code: 'HR_SPEC',
        departmentId: departments[0].id,
        level: 'L1',
      },
    }),
    prisma.designation.upsert({
      where: { code: 'ENG_MGR' },
      update: {},
      create: {
        title: 'Engineering Manager',
        code: 'ENG_MGR',
        departmentId: departments[1].id,
        level: 'L3',
      },
    }),
    prisma.designation.upsert({
      where: { code: 'SEN_DEV' },
      update: {},
      create: {
        title: 'Senior Developer',
        code: 'SEN_DEV',
        departmentId: departments[1].id,
        level: 'L2',
      },
    }),
    prisma.designation.upsert({
      where: { code: 'JR_DEV' },
      update: {},
      create: {
        title: 'Junior Developer',
        code: 'JR_DEV',
        departmentId: departments[1].id,
        level: 'L1',
      },
    }),
    prisma.designation.upsert({
      where: { code: 'SAL_MGR' },
      update: {},
      create: {
        title: 'Sales Manager',
        code: 'SAL_MGR',
        departmentId: departments[2].id,
        level: 'L3',
      },
    }),
    prisma.designation.upsert({
      where: { code: 'SAL_EXEC' },
      update: {},
      create: {
        title: 'Sales Executive',
        code: 'SAL_EXEC',
        departmentId: departments[2].id,
        level: 'L1',
      },
    }),
  ]);

  console.log(`Created ${designations.length} designations`);

  const employees = await Promise.all([
    prisma.employee.upsert({
      where: { email: 'admin@company.com' },
      update: {},
      create: {
        name: 'System Admin',
        email: 'admin@company.com',
        phone: '+1234567890',
        password: hashedPassword,
        status: 'active',
        mustChangePassword: false,
        departmentId: departments[0].id,
        designationId: designations[0].id,
        joinDate: new Date('2020-01-15'),
      },
    }),
    prisma.employee.upsert({
      where: { email: 'john.doe@company.com' },
      update: {},
      create: {
        name: 'John Doe',
        email: 'john.doe@company.com',
        phone: '+1234567891',
        password: hashedPassword,
        status: 'active',
        mustChangePassword: true,
        departmentId: departments[1].id,
        designationId: designations[2].id,
        joinDate: new Date('2021-03-20'),
        address: '123 Main St, City, Country',
        emergencyContact: 'Jane Doe: +1234567899',
      },
    }),
    prisma.employee.upsert({
      where: { email: 'jane.smith@company.com' },
      update: {},
      create: {
        name: 'Jane Smith',
        email: 'jane.smith@company.com',
        phone: '+1234567892',
        password: hashedPassword,
        status: 'active',
        mustChangePassword: true,
        departmentId: departments[1].id,
        designationId: designations[3].id,
        joinDate: new Date('2021-06-10'),
        address: '456 Oak Ave, City, Country',
        emergencyContact: 'John Smith: +1234567898',
      },
    }),
    prisma.employee.upsert({
      where: { email: 'bob.wilson@company.com' },
      update: {},
      create: {
        name: 'Bob Wilson',
        email: 'bob.wilson@company.com',
        phone: '+1234567893',
        password: hashedPassword,
        status: 'active',
        mustChangePassword: true,
        departmentId: departments[2].id,
        designationId: designations[5].id,
        joinDate: new Date('2022-01-05'),
        address: '789 Pine Rd, City, Country',
        emergencyContact: 'Alice Wilson: +1234567897',
      },
    }),
    prisma.employee.upsert({
      where: { email: 'alice.johnson@company.com' },
      update: {},
      create: {
        name: 'Alice Johnson',
        email: 'alice.johnson@company.com',
        phone: '+1234567894',
        password: hashedPassword,
        status: 'active',
        mustChangePassword: true,
        departmentId: departments[2].id,
        designationId: designations[6].id,
        joinDate: new Date('2022-08-15'),
        address: '321 Elm St, City, Country',
        emergencyContact: 'Tom Johnson: +1234567896',
      },
    }),
    prisma.employee.upsert({
      where: { email: 'david.brown@company.com' },
      update: {},
      create: {
        name: 'David Brown',
        email: 'david.brown@company.com',
        phone: '+1234567895',
        password: hashedPassword,
        status: 'inactive',
        mustChangePassword: false,
        departmentId: departments[3].id,
        joinDate: new Date('2020-06-01'),
      },
    }),
  ]);

  console.log(`Created ${employees.length} employees`);

  const categories = await Promise.all([
    prisma.category.upsert({
      where: { slug: 't-shirts' },
      update: {},
      create: {
        name: 'T-Shirts',
        slug: 't-shirts',
        description: 'Comfortable and stylish t-shirts for all occasions',
        pageTitle: 'Buy T-Shirts Online | Best Quality',
        status: 'active',
      },
    }),
    prisma.category.upsert({
      where: { slug: 'shirts' },
      update: {},
      create: {
        name: 'Shirts',
        slug: 'shirts',
        description: 'Premium quality formal and casual shirts',
        pageTitle: 'Shop Shirts Online',
        status: 'active',
      },
    }),
    prisma.category.upsert({
      where: { slug: 'denims' },
      update: {},
      create: {
        name: 'Denims',
        slug: 'denims',
        description: 'Durable denim jeans and jackets in various styles',
        pageTitle: 'Denim Jeans & Jackets',
        status: 'active',
      },
    }),
    prisma.category.upsert({
      where: { slug: 'pants' },
      update: {},
      create: {
        name: 'Pants',
        slug: 'pants',
        description: 'Classic and modern pants for everyday wear',
        status: 'draft',
      },
    }),
  ]);

  console.log(`Created ${categories.length} categories`);

  // Create subcategories
  const subcategories = await Promise.all([
    // T-Shirts subcategories
    prisma.subcategory.upsert({
      where: { slug_categoryId: { slug: 'boxy-t-shirts', categoryId: categories[0].id } },
      update: {},
      create: {
        name: 'Boxy T-Shirts',
        slug: 'boxy-t-shirts',
        categoryId: categories[0].id,
        description: 'Boxy fit t-shirts with relaxed silhouette. Perfect for a casual, streetwear look.',
        pageTitle: 'Boxy T-Shirts Collection | Premium Streetwear',
        status: 'active',
        sortOrder: 1,
      },
    }),
    prisma.subcategory.upsert({
      where: { slug_categoryId: { slug: 'regular-t-shirts', categoryId: categories[0].id } },
      update: {},
      create: {
        name: 'Regular T-Shirts',
        slug: 'regular-t-shirts',
        categoryId: categories[0].id,
        description: 'Classic regular fit t-shirts for everyday wear. Comfortable and versatile.',
        pageTitle: 'Regular T-Shirts | Everyday Comfort',
        status: 'active',
        sortOrder: 2,
      },
    }),
    prisma.subcategory.upsert({
      where: { slug_categoryId: { slug: 'oversized-t-shirts', categoryId: categories[0].id } },
      update: {},
      create: {
        name: 'Oversized T-Shirts',
        slug: 'oversized-t-shirts',
        categoryId: categories[0].id,
        description: 'Trendy oversized t-shirts with streetwear style. Modern and fashionable.',
        pageTitle: 'Oversized T-Shirts | Streetwear Fashion',
        status: 'draft',
        sortOrder: 3,
      },
    }),
    // Shirts subcategories
    prisma.subcategory.upsert({
      where: { slug_categoryId: { slug: 'casual-shirts', categoryId: categories[1].id } },
      update: {},
      create: {
        name: 'Casual Shirts',
        slug: 'casual-shirts',
        categoryId: categories[1].id,
        description: 'Comfortable casual shirts for relaxed occasions. Perfect for weekend wear.',
        pageTitle: 'Casual Shirts | Relaxed Style',
        status: 'active',
        sortOrder: 1,
      },
    }),
    prisma.subcategory.upsert({
      where: { slug_categoryId: { slug: 'formal-shirts', categoryId: categories[1].id } },
      update: {},
      create: {
        name: 'Formal Shirts',
        slug: 'formal-shirts',
        categoryId: categories[1].id,
        description: 'Professional formal shirts for business wear. Crisp and elegant.',
        pageTitle: 'Formal Shirts | Business Attire',
        status: 'active',
        sortOrder: 2,
      },
    }),
    // Denims subcategories
    prisma.subcategory.upsert({
      where: { slug_categoryId: { slug: 'slim-fit-denims', categoryId: categories[2].id } },
      update: {},
      create: {
        name: 'Slim Fit Denims',
        slug: 'slim-fit-denims',
        categoryId: categories[2].id,
        description: 'Modern slim fit denim jeans. Contemporary and stylish.',
        pageTitle: 'Slim Fit Denims | Modern Jeans',
        status: 'active',
        sortOrder: 1,
      },
    }),
    prisma.subcategory.upsert({
      where: { slug_categoryId: { slug: 'regular-fit-denims', categoryId: categories[2].id } },
      update: {},
      create: {
        name: 'Regular Fit Denims',
        slug: 'regular-fit-denims',
        categoryId: categories[2].id,
        description: 'Classic regular fit denim jeans. Timeless comfort and durability.',
        pageTitle: 'Regular Fit Denims | Classic Jeans',
        status: 'active',
        sortOrder: 2,
      },
    }),
  ]);

  console.log(`Created ${subcategories.length} subcategories`);

  // Create colors
  const colors = await Promise.all([
    prisma.color.upsert({
      where: { slug: 'black' },
      update: {},
      create: {
        name: 'Black',
        slug: 'black',
        hexCode: '#000000',
        description: 'Classic black color. Versatile and timeless, perfect for any occasion.',
        status: 'active',
        sortOrder: 1,
      },
    }),
    prisma.color.upsert({
      where: { slug: 'white' },
      update: {},
      create: {
        name: 'White',
        slug: 'white',
        hexCode: '#FFFFFF',
        description: 'Pure white color. Clean and crisp, ideal for summer collections.',
        status: 'active',
        sortOrder: 2,
      },
    }),
    prisma.color.upsert({
      where: { slug: 'navy-blue' },
      update: {},
      create: {
        name: 'Navy Blue',
        slug: 'navy-blue',
        hexCode: '#1E3A5F',
        description: 'Deep navy blue shade. Perfect for formal and casual wear.',
        status: 'active',
        sortOrder: 3,
      },
    }),
    prisma.color.upsert({
      where: { slug: 'forest-green' },
      update: {},
      create: {
        name: 'Forest Green',
        slug: 'forest-green',
        hexCode: '#2D5016',
        description: 'Rich forest green. Earthy and sophisticated tone.',
        status: 'active',
        sortOrder: 4,
      },
    }),
    prisma.color.upsert({
      where: { slug: 'burgundy' },
      update: {},
      create: {
        name: 'Burgundy',
        slug: 'burgundy',
        hexCode: '#800020',
        description: 'Deep burgundy red. Elegant and luxurious color.',
        status: 'active',
        sortOrder: 5,
      },
    }),
    prisma.color.upsert({
      where: { slug: 'charcoal-gray' },
      update: {},
      create: {
        name: 'Charcoal Gray',
        slug: 'charcoal-gray',
        hexCode: '#36454F',
        description: 'Dark charcoal gray. Modern and versatile neutral.',
        status: 'active',
        sortOrder: 6,
      },
    }),
    prisma.color.upsert({
      where: { slug: 'beige' },
      update: {},
      create: {
        name: 'Beige',
        slug: 'beige',
        hexCode: '#F5F5DC',
        description: 'Warm beige tone. Soft and neutral, great for basics.',
        status: 'active',
        sortOrder: 7,
      },
    }),
    prisma.color.upsert({
      where: { slug: 'olive' },
      update: {},
      create: {
        name: 'Olive',
        slug: 'olive',
        hexCode: '#808000',
        description: 'Military olive green. Trendy and rugged.',
        status: 'draft',
        sortOrder: 8,
      },
    }),
    prisma.color.upsert({
      where: { slug: 'sky-blue' },
      update: {},
      create: {
        name: 'Sky Blue',
        slug: 'sky-blue',
        hexCode: '#87CEEB',
        description: 'Light sky blue. Fresh and airy, perfect for spring.',
        status: 'draft',
        sortOrder: 9,
      },
    }),
    prisma.color.upsert({
      where: { slug: 'coral' },
      update: {},
      create: {
        name: 'Coral',
        slug: 'coral',
        hexCode: '#FF7F50',
        description: 'Vibrant coral pink. Bold and energetic color.',
        status: 'draft',
        sortOrder: 10,
      },
    }),
    prisma.color.upsert({
      where: { slug: 'mustard' },
      update: {},
      create: {
        name: 'Mustard',
        slug: 'mustard',
        hexCode: '#FFDB58',
        description: 'Warm mustard yellow. Retro and stylish.',
        status: 'draft',
        sortOrder: 11,
      },
    }),
    prisma.color.upsert({
      where: { slug: 'maroon' },
      update: {},
      create: {
        name: 'Maroon',
        slug: 'maroon',
        hexCode: '#800000',
        description: 'Deep maroon red. Rich and classic.',
        status: 'active',
        sortOrder: 12,
      },
    }),
  ]);

  console.log(`Created ${colors.length} colors`);

  // Create size charts
  const sizeCharts = await Promise.all([
    // T-Shirt Size Chart (in inches)
    prisma.sizeChart.upsert({
      where: { slug: 't-shirt-size-chart' },
      update: {},
      create: {
        name: 'T-Shirt Size Chart',
        slug: 't-shirt-size-chart',
        description: 'Standard size chart for regular and boxy fit t-shirts. Measurements in inches.',
        unit: 'inch',
        measurements: ['chest', 'waist', 'length', 'shoulder'],
        sizes: [
          { size: 'XS', chest: 34, waist: 28, length: 26, shoulder: 16 },
          { size: 'S', chest: 36, waist: 30, length: 27, shoulder: 17 },
          { size: 'M', chest: 38, waist: 32, length: 28, shoulder: 18 },
          { size: 'L', chest: 40, waist: 34, length: 29, shoulder: 19 },
          { size: 'XL', chest: 42, waist: 36, length: 30, shoulder: 20 },
          { size: 'XXL', chest: 44, waist: 38, length: 31, shoulder: 21 },
        ],
        categoryId: categories[0].id, // T-Shirts
        status: 'active',
        sortOrder: 1,
      },
    }),
    // Oversized T-Shirt Size Chart (in inches)
    prisma.sizeChart.upsert({
      where: { slug: 'oversized-t-shirt-size-chart' },
      update: {},
      create: {
        name: 'Oversized T-Shirt Size Chart',
        slug: 'oversized-t-shirt-size-chart',
        description: 'Relaxed fit oversized t-shirts. Size down for a more fitted look.',
        unit: 'inch',
        measurements: ['chest', 'waist', 'length', 'shoulder'],
        sizes: [
          { size: 'S', chest: 42, waist: 38, length: 29, shoulder: 20 },
          { size: 'M', chest: 44, waist: 40, length: 30, shoulder: 21 },
          { size: 'L', chest: 46, waist: 42, length: 31, shoulder: 22 },
          { size: 'XL', chest: 48, waist: 44, length: 32, shoulder: 23 },
          { size: 'XXL', chest: 50, waist: 46, length: 33, shoulder: 24 },
        ],
        categoryId: categories[0].id, // T-Shirts
        status: 'active',
        sortOrder: 2,
      },
    }),
    // Shirt Size Chart (in inches)
    prisma.sizeChart.upsert({
      where: { slug: 'shirt-size-chart' },
      update: {},
      create: {
        name: 'Shirt Size Chart',
        slug: 'shirt-size-chart',
        description: 'Size guide for formal and casual shirts. All measurements in inches.',
        unit: 'inch',
        measurements: ['chest', 'waist', 'neck', 'sleeve_length', 'shoulder'],
        sizes: [
          { size: 'S', chest: 36, waist: 30, neck: 15, sleeve_length: 32, shoulder: 17 },
          { size: 'M', chest: 38, waist: 32, neck: 15.5, sleeve_length: 33, shoulder: 18 },
          { size: 'L', chest: 40, waist: 34, neck: 16, sleeve_length: 34, shoulder: 19 },
          { size: 'XL', chest: 42, waist: 36, neck: 16.5, sleeve_length: 35, shoulder: 20 },
          { size: 'XXL', chest: 44, waist: 38, neck: 17, sleeve_length: 36, shoulder: 21 },
        ],
        categoryId: categories[1].id, // Shirts
        status: 'active',
        sortOrder: 1,
      },
    }),
    // Denims Size Chart (in inches)
    prisma.sizeChart.upsert({
      where: { slug: 'denims-size-chart' },
      update: {},
      create: {
        name: 'Denims Size Chart',
        slug: 'denims-size-chart',
        description: 'Size chart for denim jeans. Waist and inseam measurements in inches.',
        unit: 'inch',
        measurements: ['waist', 'hip', 'inseam', 'rise', 'thigh'],
        sizes: [
          { size: '28', waist: 28, hip: 36, inseam: 32, rise: 10, thigh: 20 },
          { size: '30', waist: 30, hip: 38, inseam: 32, rise: 10.5, thigh: 21 },
          { size: '32', waist: 32, hip: 40, inseam: 32, rise: 11, thigh: 22 },
          { size: '34', waist: 34, hip: 42, inseam: 32, rise: 11.5, thigh: 23 },
          { size: '36', waist: 36, hip: 44, inseam: 32, rise: 12, thigh: 24 },
          { size: '38', waist: 38, hip: 46, inseam: 32, rise: 12.5, thigh: 25 },
        ],
        categoryId: categories[2].id, // Denims
        status: 'active',
        sortOrder: 1,
      },
    }),
    // Bed Sheet Size Chart (in cm)
    prisma.sizeChart.upsert({
      where: { slug: 'bed-sheet-size-chart' },
      update: {},
      create: {
        name: 'Bed Sheet Size Chart',
        slug: 'bed-sheet-size-chart',
        description: 'Standard bed sheet dimensions for single, double, queen, and king sizes. Measurements in centimeters.',
        unit: 'cm',
        measurements: ['width', 'length', 'depth'],
        sizes: [
          { size: 'Single', width: 180, length: 275, depth: 30 },
          { size: 'Double', width: 230, length: 275, depth: 30 },
          { size: 'Queen', width: 240, length: 275, depth: 35 },
          { size: 'King', width: 275, length: 275, depth: 35 },
          { size: 'Super King', width: 300, length: 275, depth: 40 },
        ],
        status: 'active',
        sortOrder: 1,
      },
    }),
    // Bed Sheet Size Chart (in inches)
    prisma.sizeChart.upsert({
      where: { slug: 'bed-sheet-size-chart-inches' },
      update: {},
      create: {
        name: 'Bed Sheet Size Chart (Inches)',
        slug: 'bed-sheet-size-chart-inches',
        description: 'Bed sheet dimensions in inches for US/UK standards.',
        unit: 'inch',
        measurements: ['width', 'length', 'depth'],
        sizes: [
          { size: 'Twin', width: 39, length: 75, depth: 12 },
          { size: 'Full', width: 54, length: 75, depth: 12 },
          { size: 'Queen', width: 60, length: 80, depth: 14 },
          { size: 'King', width: 76, length: 80, depth: 14 },
          { size: 'Cal King', width: 72, length: 84, depth: 14 },
        ],
        status: 'active',
        sortOrder: 2,
      },
    }),
    // Duvet Cover Size Chart (in cm)
    prisma.sizeChart.upsert({
      where: { slug: 'duvet-cover-size-chart' },
      update: {},
      create: {
        name: 'Duvet Cover Size Chart',
        slug: 'duvet-cover-size-chart',
        description: 'Standard duvet cover sizes for different bed types. Measurements in centimeters.',
        unit: 'cm',
        measurements: ['width', 'length'],
        sizes: [
          { size: 'Single', width: 150, length: 200 },
          { size: 'Double', width: 200, length: 200 },
          { size: 'Queen', width: 220, length: 240 },
          { size: 'King', width: 240, length: 260 },
          { size: 'Super King', width: 260, length: 280 },
        ],
        status: 'active',
        sortOrder: 3,
      },
    }),
    // Pillow Case Size Chart (in cm)
    prisma.sizeChart.upsert({
      where: { slug: 'pillow-case-size-chart' },
      update: {},
      create: {
        name: 'Pillow Case Size Chart',
        slug: 'pillow-case-size-chart',
        description: 'Standard pillow case dimensions. Measurements in centimeters.',
        unit: 'cm',
        measurements: ['width', 'length'],
        sizes: [
          { size: 'Standard', width: 50, length: 75 },
          { size: 'Queen', width: 50, length: 90 },
          { size: 'King', width: 50, length: 100 },
          { size: 'Body Pillow', width: 50, length: 150 },
        ],
        status: 'active',
        sortOrder: 4,
      },
    }),
  ]);

  console.log(`Created ${sizeCharts.length} size charts`);

  // Create fabrics
  const fabrics = await Promise.all([
    prisma.fabric.upsert({
      where: { slug: 'premium-cotton' },
      update: {},
      create: {
        name: 'Premium Cotton',
        slug: 'premium-cotton',
        description: 'High-quality 100% cotton fabric. Soft, breathable, and perfect for t-shirts and casual wear.',
        status: 'active',
        sortOrder: 1,
      },
    }),
    prisma.fabric.upsert({
      where: { slug: 'cotton-polyester-blend' },
      update: {},
      create: {
        name: 'Cotton Polyester Blend',
        slug: 'cotton-polyester-blend',
        description: 'Durable blend fabric combining cotton comfort with polyester strength. Great for everyday wear.',
        status: 'active',
        sortOrder: 2,
      },
    }),
    prisma.fabric.upsert({
      where: { slug: 'organic-cotton' },
      update: {},
      create: {
        name: 'Organic Cotton',
        slug: 'organic-cotton',
        description: 'Eco-friendly organic cotton. Grown without pesticides or synthetic fertilizers.',
        status: 'active',
        sortOrder: 3,
      },
    }),
    prisma.fabric.upsert({
      where: { slug: 'denim-fabric' },
      update: {},
      create: {
        name: 'Denim Fabric',
        slug: 'denim-fabric',
        description: 'Heavy-duty denim fabric for jeans and jackets. Classic twill weave construction.',
        status: 'active',
        sortOrder: 4,
      },
    }),
    prisma.fabric.upsert({
      where: { slug: 'linen' },
      update: {},
      create: {
        name: 'Linen',
        slug: 'linen',
        description: 'Natural linen fabric. Lightweight, breathable, and perfect for summer clothing.',
        status: 'active',
        sortOrder: 5,
      },
    }),
    prisma.fabric.upsert({
      where: { slug: 'silk' },
      update: {},
      create: {
        name: 'Silk',
        slug: 'silk',
        description: 'Luxurious silk fabric. Smooth, elegant, and ideal for formal wear and accessories.',
        status: 'active',
        sortOrder: 6,
      },
    }),
    prisma.fabric.upsert({
      where: { slug: 'wool-blend' },
      update: {},
      create: {
        name: 'Wool Blend',
        slug: 'wool-blend',
        description: 'Premium wool blend fabric. Warm and sophisticated for winter collections.',
        status: 'active',
        sortOrder: 7,
      },
    }),
    prisma.fabric.upsert({
      where: { slug: 'jersey-knit' },
      update: {},
      create: {
        name: 'Jersey Knit',
        slug: 'jersey-knit',
        description: 'Stretchy jersey knit fabric. Comfortable and versatile for t-shirts and dresses.',
        status: 'active',
        sortOrder: 8,
      },
    }),
    prisma.fabric.upsert({
      where: { slug: 'flannel' },
      update: {},
      create: {
        name: 'Flannel',
        slug: 'flannel',
        description: 'Soft flannel fabric. Brushed surface for extra warmth and comfort.',
        status: 'active',
        sortOrder: 9,
      },
    }),
    prisma.fabric.upsert({
      where: { slug: 'canvas' },
      update: {},
      create: {
        name: 'Canvas',
        slug: 'canvas',
        description: 'Heavy-duty canvas fabric. Durable and perfect for bags, jackets, and workwear.',
        status: 'draft',
        sortOrder: 10,
      },
    }),
    prisma.fabric.upsert({
      where: { slug: 'viscose' },
      update: {},
      create: {
        name: 'Viscose',
        slug: 'viscose',
        description: 'Smooth viscose fabric. Drapes beautifully and ideal for flowy garments.',
        status: 'draft',
        sortOrder: 11,
      },
    }),
  ]);

  console.log(`Created ${fabrics.length} fabrics`);

  // ─── Products ─────────────────────────────────────────────────────────────
  console.log('\n🎨 Seeding Products...');

  // Get category, fabric, and color IDs for products
  const tshirtCategory = await prisma.category.findFirst({ where: { slug: 't-shirts' } });
  const denimCategory = await prisma.category.findFirst({ where: { slug: 'denims' } });
  
  const cottonFabric = await prisma.fabric.findFirst({ where: { slug: 'premium-cotton' } });
  const denimFabric = await prisma.fabric.findFirst({ where: { slug: 'denim-fabric' } });
  
  const blackColor = await prisma.color.findFirst({ where: { slug: 'black' } });
  const whiteColor = await prisma.color.findFirst({ where: { slug: 'white' } });
  const navyColor = await prisma.color.findFirst({ where: { slug: 'navy-blue' } });
  const greenColor = await prisma.color.findFirst({ where: { slug: 'forest-green' } });

  console.log('Category T-Shirts:', tshirtCategory?.id);
  console.log('Category Denims:', denimCategory?.id);
  console.log('Fabric Cotton:', cottonFabric?.id);
  console.log('Fabric Denim:', denimFabric?.id);
  console.log('Color Black:', blackColor?.id);
  console.log('Color White:', whiteColor?.id);
  console.log('Color Navy:', navyColor?.id);
  console.log('Color Green:', greenColor?.id);

  if (!tshirtCategory || !denimCategory || !cottonFabric || !denimFabric || !blackColor || !whiteColor || !navyColor || !greenColor) {
    console.error('❌ Missing required data for product seeding');
    console.log('Make sure to seed categories, fabrics, and colors first');
    console.log('Found - T-Shirt:', !!tshirtCategory, 'Denim:', !!denimCategory, 'Cotton:', !!cottonFabric, 'Denim Fabric:', !!denimFabric);
    console.log('Found - Black:', !!blackColor, 'White:', !!whiteColor, 'Navy:', !!navyColor, 'Green:', !!greenColor);
    process.exit(1);
  }

  const products = await Promise.all([
    // Product 1: Classic T-Shirt
    prisma.product.upsert({
      where: { slug: 'orouwan-classic-tshirt' },
      update: {},
      create: {
        name: 'Orouwan Classic T-Shirt',
        slug: 'orouwan-classic-tshirt',
        description: 'Premium quality classic t-shirt made from 100% cotton. Comfortable fit for everyday wear.',
        price: 1399,
        categoryId: tshirtCategory.id,
        fabricId: cottonFabric.id,
        status: 'active',
        pageTitle: 'Orouwan Classic T-Shirt - Premium Comfort',
        metaDescription: 'Shop our classic t-shirt made from 100% cotton. Available in multiple colors.',
        metaKeywords: 't-shirt, cotton, classic, casual, orouwan',
        variants: {
          create: [
            {
              colorId: blackColor.id,
              slug: 'orouwan-classic-tshirt-black',
              defaultImageIndex: 0,
              images: {
                create: [
                  { imageUrl: '/newproduct/主图-01-主图-01.jpg', sortOrder: 0 },
                  { imageUrl: '/newproduct/主图-02-主图-02.jpg', sortOrder: 1 },
                ],
              },
              inventory: {
                create: [
                  { size: 'S', sku: 'ORUWAN-TSH-001-BLA-S', stock: 45, buyingPrice: 450 },
                  { size: 'M', sku: 'ORUWAN-TSH-001-BLA-M', stock: 67, buyingPrice: 450 },
                  { size: 'L', sku: 'ORUWAN-TSH-001-BLA-L', stock: 52, buyingPrice: 450 },
                  { size: 'XL', sku: 'ORUWAN-TSH-001-BLA-XL', stock: 30, buyingPrice: 450 },
                  { size: 'XXL', sku: 'ORUWAN-TSH-001-BLA-XXL', stock: 15, buyingPrice: 450 },
                ],
              },
            },
            {
              colorId: whiteColor.id,
              slug: 'orouwan-classic-tshirt-white',
              defaultImageIndex: 0,
              images: {
                create: [
                  { imageUrl: '/newproduct/主图-06-主图-03.jpg', sortOrder: 0 },
                  { imageUrl: '/newproduct/主图-07-主图-01.jpg', sortOrder: 1 },
                ],
              },
              inventory: {
                create: [
                  { size: 'S', sku: 'ORUWAN-TSH-001-WHI-S', stock: 38, buyingPrice: 450 },
                  { size: 'M', sku: 'ORUWAN-TSH-001-WHI-M', stock: 71, buyingPrice: 450 },
                  { size: 'L', sku: 'ORUWAN-TSH-001-WHI-L', stock: 49, buyingPrice: 450 },
                  { size: 'XL', sku: 'ORUWAN-TSH-001-WHI-XL', stock: 25, buyingPrice: 450 },
                  { size: 'XXL', sku: 'ORUWAN-TSH-001-WHI-XXL', stock: 12, buyingPrice: 450 },
                ],
              },
            },
            {
              colorId: navyColor.id,
              slug: 'orouwan-classic-tshirt-navy',
              defaultImageIndex: 0,
              images: {
                create: [
                  { imageUrl: '/newproduct/主图-08-主图-02.jpg', sortOrder: 0 },
                ],
              },
              inventory: {
                create: [
                  { size: 'S', sku: 'ORUWAN-TSH-001-NAV-S', stock: 20, buyingPrice: 450 },
                  { size: 'M', sku: 'ORUWAN-TSH-001-NAV-M', stock: 35, buyingPrice: 450 },
                  { size: 'L', sku: 'ORUWAN-TSH-001-NAV-L', stock: 28, buyingPrice: 450 },
                  { size: 'XL', sku: 'ORUWAN-TSH-001-NAV-XL', stock: 18, buyingPrice: 450 },
                ],
              },
            },
          ],
        },
      },
    }),

    // Product 2: Premium Denim
    prisma.product.upsert({
      where: { slug: 'orouwan-premium-denim' },
      update: {},
      create: {
        name: 'Orouwan Premium Denim',
        slug: 'orouwan-premium-denim',
        description: 'High-quality premium denim jeans with slim fit. Durable and stylish.',
        price: 2499,
        categoryId: denimCategory.id,
        fabricId: denimFabric.id,
        status: 'active',
        pageTitle: 'Orouwan Premium Denim - Slim Fit Jeans',
        metaDescription: 'Shop our premium denim jeans. Perfect fit and superior quality.',
        metaKeywords: 'denim, jeans, slim fit, premium, orouwan',
        variants: {
          create: [
            {
              colorId: navyColor.id,
              slug: 'orouwan-premium-denim-navy',
              defaultImageIndex: 0,
              images: {
                create: [
                  { imageUrl: '/newproduct/主图-09-主图-03.jpg', sortOrder: 0 },
                  { imageUrl: '/newproduct/主图-10-主图-04.jpg', sortOrder: 1 },
                ],
              },
              inventory: {
                create: [
                  { size: '28', sku: 'ORUWAN-DEN-002-NAV-28', stock: 15, buyingPrice: 1200 },
                  { size: '30', sku: 'ORUWAN-DEN-002-NAV-30', stock: 25, buyingPrice: 1200 },
                  { size: '32', sku: 'ORUWAN-DEN-002-NAV-32', stock: 42, buyingPrice: 1200 },
                  { size: '34', sku: 'ORUWAN-DEN-002-NAV-34', stock: 35, buyingPrice: 1200 },
                  { size: '36', sku: 'ORUWAN-DEN-002-NAV-36', stock: 20, buyingPrice: 1200 },
                ],
              },
            },
            {
              colorId: blackColor.id,
              slug: 'orouwan-premium-denim-black',
              defaultImageIndex: 0,
              images: {
                create: [
                  { imageUrl: '/newproduct/主图-11-主图-05.jpg', sortOrder: 0 },
                ],
              },
              inventory: {
                create: [
                  { size: '28', sku: 'ORUWAN-DEN-002-BLA-28', stock: 12, buyingPrice: 1200 },
                  { size: '30', sku: 'ORUWAN-DEN-002-BLA-30', stock: 18, buyingPrice: 1200 },
                  { size: '32', sku: 'ORUWAN-DEN-002-BLA-32', stock: 28, buyingPrice: 1200 },
                  { size: '34', sku: 'ORUWAN-DEN-002-BLA-34', stock: 22, buyingPrice: 1200 },
                  { size: '36', sku: 'ORUWAN-DEN-002-BLA-36', stock: 15, buyingPrice: 1200 },
                ],
              },
            },
          ],
        },
      },
    }),

    // Product 3: Green Regular T-Shirt
    prisma.product.upsert({
      where: { slug: 'orouwan-green-regular-tshirt' },
      update: {},
      create: {
        name: 'Orouwan Green Regular T-Shirt',
        slug: 'orouwan-green-regular-tshirt',
        description: 'Comfortable regular fit t-shirt in forest green. Perfect for casual outings.',
        price: 999,
        categoryId: tshirtCategory.id,
        fabricId: cottonFabric.id,
        status: 'active',
        pageTitle: 'Orouwan Green Regular T-Shirt',
        metaDescription: 'Shop our green regular fit t-shirt. Comfortable and affordable.',
        metaKeywords: 't-shirt, green, regular fit, casual, orouwan',
        variants: {
          create: [
            {
              colorId: greenColor.id,
              slug: 'orouwan-green-regular-tshirt-green',
              defaultImageIndex: 0,
              images: {
                create: [
                  { imageUrl: '/newproduct/主图-09-主图-03.jpg', sortOrder: 0 },
                  { imageUrl: '/newproduct/主图-10-主图-04.jpg', sortOrder: 1 },
                ],
              },
              inventory: {
                create: [
                  { size: 'S', sku: 'ORUWAN-TSH-003-GRN-S', stock: 30, buyingPrice: 350 },
                  { size: 'M', sku: 'ORUWAN-TSH-003-GRN-M', stock: 45, buyingPrice: 350 },
                  { size: 'L', sku: 'ORUWAN-TSH-003-GRN-L', stock: 38, buyingPrice: 350 },
                  { size: 'XL', sku: 'ORUWAN-TSH-003-GRN-XL', stock: 22, buyingPrice: 350 },
                ],
              },
            },
            {
              colorId: blackColor.id,
              slug: 'orouwan-green-regular-tshirt-black',
              defaultImageIndex: 0,
              images: {
                create: [
                  { imageUrl: '/newproduct/主图-10-主图-04.jpg', sortOrder: 0 },
                ],
              },
              inventory: {
                create: [
                  { size: 'S', sku: 'ORUWAN-TSH-003-BLA-S', stock: 25, buyingPrice: 350 },
                  { size: 'M', sku: 'ORUWAN-TSH-003-BLA-M', stock: 40, buyingPrice: 350 },
                  { size: 'L', sku: 'ORUWAN-TSH-003-BLA-L', stock: 35, buyingPrice: 350 },
                  { size: 'XL', sku: 'ORUWAN-TSH-003-BLA-XL', stock: 20, buyingPrice: 350 },
                ],
              },
            },
          ],
        },
      },
    }),
  ]);

  console.log(`✅ Created ${products.length} products with variants`);
  console.log(`   Total variants: ${products.reduce((sum, p) => sum + (p.variants?.length || 0), 0)}`);

  console.log('\n✅ Seeding complete!');
  console.log('\nTest Accounts:');
  console.log('  Admin:  admin@company.com  / employee123');
  console.log('  Staff:  john.doe@company.com / employee123');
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