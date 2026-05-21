import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const CATEGORIES = [
  { slug: 'lap-trinh-web', name: 'Lập trình web', sortOrder: 1 },
  { slug: 'mobile', name: 'Mobile', sortOrder: 2 },
  { slug: 'ai-ml', name: 'AI/ML', sortOrder: 3 },
  { slug: 'devops', name: 'DevOps', sortOrder: 4 },
  { slug: 'soft-skill', name: 'Soft skill', sortOrder: 5 },
];

async function main() {
  const adminEmail = 'admin@bankhoahoc.com';
  const adminPassword = 'Admin@2026';

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existing) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        fullName: 'Bankhoahoc Admin',
        role: Role.ADMIN,
        emailVerified: true,
      },
    });
    console.log(`✓ Admin created: ${adminEmail} / ${adminPassword}`);
  } else {
    console.log(`✓ Admin exists: ${adminEmail}`);
  }

  for (const c of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, sortOrder: c.sortOrder },
      create: c,
    });
  }
  console.log(`✓ Categories seeded (${CATEGORIES.length})`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
