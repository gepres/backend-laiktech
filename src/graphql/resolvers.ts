import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

const ALERT_THRESHOLD = 5;

const configInclude = {
  plant: true,
  operation: true,
  customerType: true,
  company: true,
  volumeRange: true,
} as const;

type ConfigWithRelations = Prisma.OperationConfigGetPayload<{
  include: typeof configInclude;
}>;

function enrichConfig(config: ConfigWithRelations) {
  return { ...config, hasAlert: config.margin <= ALERT_THRESHOLD };
}

async function upsertConfig(input: {
  plantId: number;
  operationId: number;
  customerTypeId: number;
  companyId?: number | null;
  volumeRangeId: number;
  margin: number;
}): Promise<ConfigWithRelations> {
  const { plantId, operationId, customerTypeId, companyId = null, volumeRangeId, margin } = input;

  // Prisma no soporta upsert con null en compound unique → findFirst + create/update
  if (companyId === null) {
    const existing = await prisma.operationConfig.findFirst({
      where: { plantId, operationId, customerTypeId, companyId: null, volumeRangeId },
    });
    if (existing) {
      return prisma.operationConfig.update({
        where: { id: existing.id },
        data: { margin },
        include: configInclude,
      });
    }
    return prisma.operationConfig.create({
      data: { plantId, operationId, customerTypeId, companyId: null, volumeRangeId, margin },
      include: configInclude,
    });
  }

  return prisma.operationConfig.upsert({
    where: {
      plantId_operationId_customerTypeId_companyId_volumeRangeId: {
        plantId, operationId, customerTypeId, companyId, volumeRangeId,
      },
    },
    update: { margin },
    create: { plantId, operationId, customerTypeId, companyId, volumeRangeId, margin },
    include: configInclude,
  });
}

export const resolvers = {
  Query: {
    plants: () => prisma.plant.findMany(),

    operations: () =>
      prisma.operation.findMany({ orderBy: { order: 'asc' } }),

    customerTypes: () =>
      prisma.customerType.findMany({ include: { companies: true } }),

    companies: () =>
      prisma.company.findMany({ include: { customerType: true } }),

    volumeRanges: () =>
      prisma.volumeRange.findMany({ orderBy: { sortOrder: 'asc' } }),

    operationConfigsByPlant: async (_: unknown, { plantId }: { plantId: number }) => {
      const [operations, customerTypes, allConfigs] = await Promise.all([
        prisma.operation.findMany({ orderBy: { order: 'asc' } }),
        prisma.customerType.findMany({ include: { companies: true } }),
        prisma.operationConfig.findMany({
          where: { plantId },
          include: configInclude,
        }),
      ]);

      return operations.map((operation:any) => {
        const opConfigs = allConfigs.filter((c:any) => c.operationId === operation.id);

        const customerTypeConfigs = customerTypes.map((ct:any) => {
          const typeConfigs = opConfigs
            .filter((c:any) => c.customerTypeId === ct.id && c.companyId === null)
            .sort((a:any, b:any) => a.volumeRange.sortOrder - b.volumeRange.sortOrder)
            .map(enrichConfig);

          const companyConfigs = ct.companies.map((company:any) => ({
            company,
            configs: opConfigs
              .filter((c:any) => c.customerTypeId === ct.id && c.companyId === company.id)
              .sort((a:any, b:any) => a.volumeRange.sortOrder - b.volumeRange.sortOrder)
              .map(enrichConfig),
          }));

          return { customerType: ct, configs: typeConfigs, companyConfigs };
        });

        return { operation, customerTypeConfigs };
      });
    },
  },

  Mutation: {
    createCompany: (
      _: unknown,
      { input }: { input: { name: string; classColor?: string; priceLink?: string; customerTypeId: number } }
    ) =>
      prisma.company.create({
        data: input,
        include: { customerType: true },
      }),

    updateCompany: (
      _: unknown,
      { id, input }: { id: number; input: { name?: string; classColor?: string; priceLink?: string } }
    ) =>
      prisma.company.update({
        where: { id },
        data: input,
        include: { customerType: true },
      }),

    deleteCompany: async (_: unknown, { id }: { id: number }) => {
      await prisma.operationConfig.deleteMany({ where: { companyId: id } });
      await prisma.company.delete({ where: { id } });
      return true;
    },

    upsertOperationConfig: async (
      _: unknown,
      { input }: { input: { plantId: number; operationId: number; customerTypeId: number; companyId?: number | null; volumeRangeId: number; margin: number } }
    ) => enrichConfig(await upsertConfig(input)),

    upsertManyOperationConfigs: async (
      _: unknown,
      { inputs }: { inputs: { plantId: number; operationId: number; customerTypeId: number; companyId?: number | null; volumeRangeId: number; margin: number }[] }
    ) => {
      const results = await Promise.all(inputs.map(upsertConfig));
      return results.map(enrichConfig);
    },
  },
};
