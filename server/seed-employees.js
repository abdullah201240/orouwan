require('dotenv').config();
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('./dist/generated/prisma/client');
const bcrypt = require('bcrypt');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('\n👥 Seeding Employees...\n');

  const hashedPassword = await bcrypt.hash('employee123', 10);

  // Create departments first (needed for employees)
  const departments = await Promise.all([
    prisma.department.upsert({
      where: { code: 'HR' },
      update: {},
      create: {
        name: 'Human Resources',
        code: 'HR',
        description: 'HR Department',
      },
    }),
    prisma.department.upsert({
      where: { code: 'ENG' },
      update: {},
      create: {
        name: 'Engineering',
        code: 'ENG',
        description: 'Engineering Department',
      },
    }),
    prisma.department.upsert({
      where: { code: 'SAL' },
      update: {},
      create: {
        name: 'Sales',
        code: 'SAL',
        description: 'Sales Department',
      },
    }),
  ]);

  console.log(`✅ Created ${departments.length} departments`);

  // Create designations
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
      where: { code: 'SAL_MGR' },
      update: {},
      create: {
        title: 'Sales Manager',
        code: 'SAL_MGR',
        departmentId: departments[2].id,
        level: 'L3',
      },
    }),
  ]);

  console.log(`✅ Created ${designations.length} designations`);

  // Create employees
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
        designationId: designations[1].id,
        joinDate: new Date('2021-03-20'),
        address: '123 Main St, City, Country',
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
        designationId: designations[2].id,
        joinDate: new Date('2021-06-10'),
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
        designationId: designations[3].id,
        joinDate: new Date('2022-01-05'),
      },
    }),
  ]);

  console.log(`\n✅ Created ${employees.length} employees\n`);
  
  console.log('📋 Employee List:');
  employees.forEach((emp, index) => {
    console.log(`  ${index + 1}. ${emp.name} - ${emp.email}`);
  });

  console.log('\n🔐 Test Credentials:');
  console.log('  Email: admin@company.com');
  console.log('  Password: employee123');
  
  console.log('\n✅ Employee seeding complete!');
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
