import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Limpia en orden para respetar FK
  await prisma.operationConfig.deleteMany();
  await prisma.company.deleteMany();
  await prisma.volumeRange.deleteMany();
  await prisma.operation.deleteMany();
  await prisma.customerType.deleteMany();
  await prisma.plant.deleteMany();

  // Planta
  const peru = await prisma.plant.create({ data: { name: 'Perú', country: 'PE' } });

  // Operaciones en el orden correcto del sidebar
  const operationNames = [
    'Precio Base',
    'Waste',
    'Costos indirectos',
    'Clientes',
    'Comisiones',
    'Tipos de cambio',
    'Tasa financiera',
    'Logística',
    'Embalaje especial',
  ];

  const operations = await Promise.all(
    operationNames.map((name, i) =>
      prisma.operation.create({ data: { name, order: i + 1 } })
    )
  );

  // Tipos de clientes
  const customerTypesData = [
    { name: 'Tipo A', clientCount: 3, basePrice: 250 },
    { name: 'Tipo B', clientCount: 79, basePrice: 300 },
    { name: 'Tipo C', clientCount: 36, basePrice: 350 },
    { name: 'Sin tipo de cliente', clientCount: 36, basePrice: 350 },
  ];

  const customerTypes = await Promise.all(
    customerTypesData.map((ct) => prisma.customerType.create({ data: ct }))
  );

  const tipoA = customerTypes[0];

  // Empresas dentro de Tipo A
  const companiesData = [
    { name: 'KROWDY', classColor: 'blue', priceLink: 'Por estructura', customerTypeId: tipoA.id },
    { name: 'DEVELOP INC', classColor: 'green', priceLink: 'No vincular', customerTypeId: tipoA.id },
    { name: 'SONAR INC', classColor: 'orange', priceLink: 'Por estructura', customerTypeId: tipoA.id },
  ];

  const companies = await Promise.all(
    companiesData.map((c) => prisma.company.create({ data: c }))
  );

  // Rangos de volumen
  const volumeRangesData = [
    { label: '300kg', valueKg: 300, sortOrder: 1 },
    { label: '500kg', valueKg: 500, sortOrder: 2 },
    { label: '1T', valueKg: 1000, sortOrder: 3 },
    { label: '3T', valueKg: 3000, sortOrder: 4 },
    { label: '5T', valueKg: 5000, sortOrder: 5 },
    { label: '10T', valueKg: 10000, sortOrder: 6 },
    { label: '20T', valueKg: 20000, sortOrder: 7 },
    { label: '30T', valueKg: 30000, sortOrder: 8 },
  ];

  const volumeRanges = await Promise.all(
    volumeRangesData.map((vr) => prisma.volumeRange.create({ data: vr }))
  );

  // Márgenes por defecto por tipo de cliente
  const defaultMargins: Record<string, number> = {
    'Tipo A': 15,
    'Tipo B': 20,
    'Tipo C': 25,
    'Sin tipo de cliente': 30,
  };

  // Configs para CustomerType (companyId = null)
  // createMany no soporta null en unique compuesto en SQLite → creates individuales
  for (const op of operations) {
    for (const ct of customerTypes) {
      for (const vr of volumeRanges) {
        await prisma.operationConfig.create({
          data: {
            plantId: peru.id,
            operationId: op.id,
            customerTypeId: ct.id,
            companyId: null,
            volumeRangeId: vr.id,
            margin: defaultMargins[ct.name] ?? 15,
          },
        });
      }
    }
  }

  // Configs para empresas de Tipo A — DEVELOP INC con alerta en 3T, SONAR INC en 500kg
  const companyMargins: Record<string, number[]> = {
    KROWDY:        [15, 15, 15, 15, 15, 15, 15, 15],
    'DEVELOP INC': [15, 15, 15,  1, 14, 20, 15, 15],
    'SONAR INC':   [15,  3, 15, 15, 15, 15, 15, 15],
  };

  for (const op of operations) {
    for (const company of companies) {
      const margins = companyMargins[company.name] ?? Array(8).fill(15);
      for (let i = 0; i < volumeRanges.length; i++) {
        await prisma.operationConfig.create({
          data: {
            plantId: peru.id,
            operationId: op.id,
            customerTypeId: tipoA.id,
            companyId: company.id,
            volumeRangeId: volumeRanges[i].id,
            margin: margins[i],
          },
        });
      }
    }
  }

  console.log('Seed completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
