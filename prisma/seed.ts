import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const organizationId = '11111111-1111-4111-8111-111111111111';
  const siteId = '22222222-2222-4222-8222-222222222222';
  const userId = '33333333-3333-4333-8333-333333333333';

  await prisma.organization.upsert({
    where: { id: organizationId },
    update: {},
    create: { id: organizationId, name: 'UMOJA Démo', slug: 'umoja-demo', businessType: 'MIXED' },
  });
  const defaultModules = ['CATALOG', 'INVENTORY', 'SALES', 'CASH', 'CUSTOMERS', 'SUPPLIERS', 'PURCHASES', 'EXPENSES', 'REPORTS', 'TABLE_SERVICE', 'KITCHEN'] as const;
  for (const key of defaultModules) {
    await prisma.organizationModule.upsert({
      where: { organizationId_key: { organizationId, key } },
      update: {},
      create: { organizationId, key, enabled: true },
    });
  }

  await prisma.site.upsert({
    where: { organizationId_code: { organizationId, code: 'KIN-01' } },
    update: {},
    create: { id: siteId, organizationId, name: 'Établissement démo', code: 'KIN-01' },
  });
  await prisma.user.upsert({
    where: { id: userId },
    update: {},
    create: {
      id: userId,
      email: 'demo@umoja.local',
      displayName: 'Utilisateur démo',
      passwordHash: 'NOT-A-LOGIN-CREDENTIAL',
      memberships: { create: { organizationId, role: 'OWNER' } },
    },
  });

  const samples = [
    { sku: 'DEMO-001', name: 'Eau minérale 1,5L', purchasePrice: 500, sellingPrice: 1000, quantity: 40 },
    { sku: 'DEMO-002', name: 'Savon de toilette', purchasePrice: 1200, sellingPrice: 1800, quantity: 25 },
    { sku: 'DEMO-003', name: 'Sucre 1kg', purchasePrice: 2500, sellingPrice: 3200, quantity: 15 },
  ];
  for (const item of samples) {
    const product = await prisma.product.upsert({
      where: { organizationId_sku: { organizationId, sku: item.sku } },
      update: {},
      create: {
        organizationId, sku: item.sku, name: item.name,
        purchasePrice: item.purchasePrice, sellingPrice: item.sellingPrice,
      },
    });
    const balance = await prisma.inventoryBalance.findUnique({
      where: { organizationId_siteId_productId: { organizationId, siteId, productId: product.id } },
    });
    if (!balance) {
      await prisma.inventoryBalance.create({
        data: { organizationId, siteId, productId: product.id, quantity: item.quantity },
      });
      await prisma.stockMovement.create({
        data: { organizationId, siteId, productId: product.id, type: 'OPENING', quantity: item.quantity, unitCost: item.purchasePrice, reason: 'Stock de démonstration' },
      });
    }
  }
  console.log('Données de démonstration prêtes.');
}

main().finally(async () => prisma.$disconnect());
