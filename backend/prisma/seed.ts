import { PrismaClient, QuestionSource, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

interface BaseQuestion {
  text: string;
  type: 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'SELECT' | 'MULTISELECT' | 'DATE' | 'TEXTAREA';
  required: boolean;
  category: string;
  helpText?: string;
  stepNumber: number;
  order: number;
  options?: string[];
  placeholder?: string;
  validation?: Record<string, any>;
}

// Base questions for different product categories
const BASE_QUESTIONS: Record<string, BaseQuestion[]> = {
  // Universal questions for all products
  universal: [
    {
      text: 'What is the primary purpose of this product?',
      type: 'TEXTAREA',
      required: true,
      category: 'general',
      helpText: 'Describe what this product is designed to do and who it\'s for',
      stepNumber: 1,
      order: 1,
    },
    {
      text: 'Where is this product manufactured?',
      type: 'TEXT',
      required: true,
      category: 'sourcing',
      helpText: 'Country or region of manufacturing',
      stepNumber: 1,
      order: 2,
    },
    {
      text: 'Does your product have any third-party certifications?',
      type: 'MULTISELECT',
      required: false,
      category: 'compliance',
      options: [
        'ISO 9001',
        'ISO 14001',
        'Fair Trade',
        'B Corp',
        'Organic',
        'Cruelty-Free',
        'Non-GMO',
        'Vegan',
        'FSC',
        'Energy Star',
        'None',
      ],
      helpText: 'Select all that apply',
      stepNumber: 2,
      order: 3,
    },
  ],

  // Food & Beverage specific questions
  food: [
    {
      text: 'What are the main ingredients in this product?',
      type: 'TEXTAREA',
      required: true,
      category: 'ingredients',
      helpText: 'List the primary ingredients in order of quantity',
      stepNumber: 2,
      order: 1,
    },
    {
      text: 'Does this product contain any of the following allergens?',
      type: 'MULTISELECT',
      required: true,
      category: 'safety',
      options: [
        'Dairy/Milk',
        'Eggs',
        'Fish',
        'Shellfish',
        'Tree Nuts',
        'Peanuts',
        'Wheat/Gluten',
        'Soy',
        'None of these',
      ],
      helpText: 'Select all allergens present in the product',
      stepNumber: 2,
      order: 2,
    },
    {
      text: 'What percentage of ingredients are organic?',
      type: 'NUMBER',
      required: true,
      category: 'sustainability',
      placeholder: 'Enter 0-100',
      validation: { min: 0, max: 100 },
      helpText: 'Percentage of certified organic ingredients',
      stepNumber: 3,
      order: 3,
    },
    {
      text: 'Does this product contain artificial preservatives?',
      type: 'BOOLEAN',
      required: true,
      category: 'ingredients',
      helpText: 'This includes additives like BHA, BHT, sodium benzoate, etc.',
      stepNumber: 3,
      order: 4,
    },
    {
      text: 'What is the nutritional rating of this product?',
      type: 'SELECT',
      required: false,
      category: 'health',
      options: ['A (Excellent)', 'B (Good)', 'C (Average)', 'D (Poor)', 'Not Rated'],
      stepNumber: 3,
      order: 5,
    },
  ],

  // Skincare & Beauty products
  skincare: [
    {
      text: 'What are the active ingredients in this product?',
      type: 'TEXTAREA',
      required: true,
      category: 'ingredients',
      helpText: 'List the key active ingredients',
      stepNumber: 2,
      order: 1,
    },
    {
      text: 'Has this product been dermatologically tested?',
      type: 'BOOLEAN',
      required: true,
      category: 'safety',
      helpText: 'Testing by qualified dermatologists or accredited labs',
      stepNumber: 2,
      order: 2,
    },
    {
      text: 'Which of these harmful chemicals are NOT present?',
      type: 'MULTISELECT',
      required: true,
      category: 'safety',
      options: [
        'Parabens',
        'Sulfates (SLS/SLES)',
        'Phthalates',
        'Synthetic Fragrances',
        'Formaldehyde',
        'Triclosan',
        'Mineral Oil',
        'All are present',
      ],
      helpText: 'Select all harmful chemicals that are NOT in your product',
      stepNumber: 3,
      order: 3,
    },
    {
      text: 'Is your packaging recyclable or biodegradable?',
      type: 'SELECT',
      required: true,
      category: 'sustainability',
      options: [
        'Fully recyclable',
        'Partially recyclable',
        'Biodegradable',
        'Both recyclable and biodegradable',
        'Not recyclable',
      ],
      stepNumber: 3,
      order: 4,
    },
    {
      text: 'Is this product cruelty-free (not tested on animals)?',
      type: 'BOOLEAN',
      required: true,
      category: 'ethics',
      helpText: 'No animal testing at any stage of product development',
      stepNumber: 3,
      order: 5,
    },
  ],

  // Clothing & Apparel
  clothing: [
    {
      text: 'What materials is this product made from?',
      type: 'MULTISELECT',
      required: true,
      category: 'materials',
      options: [
        'Organic Cotton',
        'Conventional Cotton',
        'Polyester',
        'Recycled Polyester',
        'Wool',
        'Silk',
        'Linen',
        'Hemp',
        'Bamboo',
        'Leather',
        'Vegan Leather',
        'Other',
      ],
      helpText: 'Select all materials used',
      stepNumber: 2,
      order: 1,
    },
    {
      text: 'What percentage of materials are sustainably sourced?',
      type: 'NUMBER',
      required: true,
      category: 'sustainability',
      placeholder: 'Enter 0-100',
      validation: { min: 0, max: 100 },
      stepNumber: 2,
      order: 2,
    },
    {
      text: 'Are workers in your supply chain paid fair wages?',
      type: 'BOOLEAN',
      required: true,
      category: 'ethics',
      helpText: 'Fair wages as defined by local labor laws and living wage standards',
      stepNumber: 3,
      order: 3,
    },
    {
      text: 'Does your company conduct regular factory audits?',
      type: 'BOOLEAN',
      required: true,
      category: 'ethics',
      helpText: 'Regular inspection of manufacturing facilities for working conditions',
      stepNumber: 3,
      order: 4,
    },
    {
      text: 'What is your garment\'s care impact?',
      type: 'SELECT',
      required: false,
      category: 'sustainability',
      options: [
        'Low (cold wash, air dry)',
        'Medium (warm wash, tumble dry low)',
        'High (hot wash, tumble dry high)',
        'Dry clean only',
      ],
      helpText: 'Environmental impact of caring for this garment',
      stepNumber: 4,
      order: 5,
    },
  ],

  // Electronics & Technology
  electronics: [
    {
      text: 'What is the expected product lifespan?',
      type: 'NUMBER',
      required: true,
      category: 'durability',
      placeholder: 'Years',
      helpText: 'Expected duration before product needs replacement',
      stepNumber: 2,
      order: 1,
    },
    {
      text: 'Is this product repairable by users or third parties?',
      type: 'BOOLEAN',
      required: true,
      category: 'repairability',
      helpText: 'Can users access parts and repair documentation?',
      stepNumber: 2,
      order: 2,
    },
    {
      text: 'What is the repairability score?',
      type: 'SELECT',
      required: false,
      category: 'repairability',
      options: ['1-2 (Very Difficult)', '3-4 (Difficult)', '5-6 (Moderate)', '7-8 (Easy)', '9-10 (Very Easy)', 'Not Rated'],
      helpText: 'Based on iFixit or similar standards',
      stepNumber: 2,
      order: 3,
    },
    {
      text: 'Does this product contain conflict minerals?',
      type: 'SELECT',
      required: true,
      category: 'ethics',
      options: [
        'No conflict minerals',
        'Conflict-free certified',
        'Some conflict minerals (disclosed)',
        'Unknown',
      ],
      helpText: 'Tin, tantalum, tungsten, gold from conflict-affected regions',
      stepNumber: 3,
      order: 4,
    },
    {
      text: 'What is your e-waste recycling program?',
      type: 'TEXTAREA',
      required: false,
      category: 'sustainability',
      placeholder: 'Describe your take-back or recycling program',
      stepNumber: 3,
      order: 5,
    },
  ],

  // Toys & Children's Products
  toys: [
    {
      text: 'What is the recommended age range for this product?',
      type: 'TEXT',
      required: true,
      category: 'safety',
      placeholder: 'e.g., 3-6 years',
      helpText: 'Age range for safe use',
      stepNumber: 2,
      order: 1,
    },
    {
      text: 'Has this product been tested for harmful chemicals?',
      type: 'BOOLEAN',
      required: true,
      category: 'safety',
      helpText: 'Testing for BPA, phthalates, lead, and other toxins',
      stepNumber: 2,
      order: 2,
    },
    {
      text: 'Does this product meet safety standards?',
      type: 'MULTISELECT',
      required: true,
      category: 'compliance',
      options: [
        'ASTM F963 (US)',
        'EN71 (Europe)',
        'CPSIA (US)',
        'CE Marking',
        'ISO 8124',
        'Other',
        'None',
      ],
      helpText: 'Select all applicable safety standards',
      stepNumber: 2,
      order: 3,
    },
    {
      text: 'What materials is this toy made from?',
      type: 'MULTISELECT',
      required: true,
      category: 'materials',
      options: ['Wood', 'Plastic (BPA-free)', 'Plastic (standard)', 'Fabric', 'Metal', 'Rubber', 'Other'],
      stepNumber: 3,
      order: 4,
    },
  ],
};

async function main() {
  console.log('🌱 Starting database seed...\n');

  // Clean existing data (for development only)
  console.log('🧹 Cleaning existing data...');
  await prisma.answer.deleteMany();
  await prisma.report.deleteMany();
  await prisma.question.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();
  await prisma.company.deleteMany();
  console.log('✅ Cleaned existing data\n');

  // Create companies
  console.log('🏢 Creating sample companies...');
  const companies = await Promise.all([
    prisma.company.create({
      data: {
        name: 'GreenLife Organic Foods',
        industry: 'Food & Beverage',
        website: 'https://greenlifefoods.example.com',
        email: 'contact@greenlifefoods.example.com',
        description: 'Organic and sustainable food products',
        isVerified: true,
      },
    }),
    prisma.company.create({
      data: {
        name: 'PureGlow Skincare',
        industry: 'Beauty & Personal Care',
        website: 'https://pureglow.example.com',
        email: 'info@pureglow.example.com',
        description: 'Natural and cruelty-free skincare solutions',
        isVerified: true,
      },
    }),
    prisma.company.create({
      data: {
        name: 'EcoWear Fashion',
        industry: 'Apparel & Fashion',
        website: 'https://ecowear.example.com',
        email: 'support@ecowear.example.com',
        description: 'Sustainable and ethical clothing brand',
        isVerified: false,
      },
    }),
  ]);
  console.log(`✅ Created ${companies.length} companies\n`);

  // Create users
  console.log('👥 Creating sample users...');
  const hashedPassword = await bcrypt.hash('password123', 10);
  
  const users = await Promise.all([
    prisma.user.create({
      data: {
        email: 'admin@clarifai.com',
        password: hashedPassword,
        name: 'Admin User',
        role: UserRole.ADMIN,
        isActive: true,
      },
    }),
    prisma.user.create({
      data: {
        email: 'user@greenlifefoods.com',
        password: hashedPassword,
        name: 'John Green',
        role: UserRole.COMPANY_ADMIN,
        companyId: companies[0].id,
        isActive: true,
      },
    }),
    prisma.user.create({
      data: {
        email: 'sarah@pureglow.com',
        password: hashedPassword,
        name: 'Sarah Pure',
        role: UserRole.COMPANY_ADMIN,
        companyId: companies[1].id,
        isActive: true,
      },
    }),
    prisma.user.create({
      data: {
        email: 'demo@example.com',
        password: hashedPassword,
        name: 'Demo User',
        role: UserRole.USER,
        isActive: true,
      },
    }),
  ]);
  console.log(`✅ Created ${users.length} users\n`);

  // Create base questions for each category
  console.log('❓ Creating base questions...');
  let totalQuestions = 0;

  for (const [category, questions] of Object.entries(BASE_QUESTIONS)) {
    const categoryQuestions = await Promise.all(
      questions.map((q) =>
        prisma.question.create({
          data: {
            text: q.text,
            type: q.type,
            required: q.required,
            category: q.category,
            helpText: q.helpText,
            placeholder: q.placeholder,
            options: q.options ? JSON.stringify(q.options) : undefined,
            validation: q.validation ? JSON.stringify(q.validation) : undefined,
            source: QuestionSource.BASE,
            stepNumber: q.stepNumber,
            order: q.order,
            intentTags: [category, q.category],
            isActive: true,
          },
        })
      )
    );
    console.log(`  ✅ Created ${categoryQuestions.length} base questions for ${category}`);
    totalQuestions += categoryQuestions.length;
  }
  console.log(`✅ Total base questions created: ${totalQuestions}\n`);

  // Create sample products
  console.log('📦 Creating sample products...');
  const products = await Promise.all([
    prisma.product.create({
      data: {
        name: 'Organic Almond Butter',
        category: 'Food',
        description: 'Pure organic almond butter with no additives',
        brand: 'GreenLife',
        sku: 'GL-AB-001',
        companyId: companies[0].id,
        submittedBy: users[1].email,
        status: 'DRAFT',
        currentStep: 1,
        totalSteps: 5,
      },
    }),
    prisma.product.create({
      data: {
        name: 'Hydrating Face Serum',
        category: 'Skincare',
        description: 'Natural hyaluronic acid face serum',
        brand: 'PureGlow',
        sku: 'PG-FS-100',
        companyId: companies[1].id,
        submittedBy: users[2].email,
        status: 'DRAFT',
        currentStep: 1,
        totalSteps: 5,
      },
    }),
  ]);
  console.log(`✅ Created ${products.length} sample products\n`);

  console.log('🎉 Database seed completed successfully!');
  console.log('\n📊 Summary:');
  console.log(`  - Companies: ${companies.length}`);
  console.log(`  - Users: ${users.length}`);
  console.log(`  - Base Questions: ${totalQuestions}`);
  console.log(`  - Sample Products: ${products.length}`);
  console.log('\n🔐 Login Credentials:');
  console.log('  Admin: admin@clarifai.com / password123');
  console.log('  Company Admin 1: user@greenlifefoods.com / password123');
  console.log('  Company Admin 2: sarah@pureglow.com / password123');
  console.log('  Demo User: demo@example.com / password123');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
