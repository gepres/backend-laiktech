export const typeDefs = `#graphql
  type Plant {
    id: Int!
    name: String!
    country: String!
  }

  type Operation {
    id: Int!
    name: String!
    order: Int!
  }

  type CustomerType {
    id: Int!
    name: String!
    clientCount: Int!
    basePrice: Float!
    companies: [Company!]!
  }

  type Company {
    id: Int!
    name: String!
    classColor: String
    priceLink: String
    customerType: CustomerType!
  }

  type VolumeRange {
    id: Int!
    label: String!
    valueKg: Float!
    sortOrder: Int!
  }

  type OperationConfig {
    id: Int!
    margin: Float!
    hasAlert: Boolean!
    plant: Plant!
    operation: Operation!
    customerType: CustomerType!
    company: Company          # null = aplica al tipo completo
    volumeRange: VolumeRange!
  }

  # Configs de una empresa para todos los rangos de volumen
  type CompanyConfig {
    company: Company!
    configs: [OperationConfig!]!
  }

  # Configs de un tipo de cliente + sus empresas expandibles
  type CustomerTypeConfig {
    customerType: CustomerType!
    configs: [OperationConfig!]!       # configs del tipo (companyId = null)
    companyConfigs: [CompanyConfig!]!  # configs por empresa
  }

  type OperationWithConfigs {
    operation: Operation!
    customerTypeConfigs: [CustomerTypeConfig!]!
  }

  type Query {
    plants: [Plant!]!
    operations: [Operation!]!
    customerTypes: [CustomerType!]!
    companies: [Company!]!
    volumeRanges: [VolumeRange!]!

    # Consulta principal: operaciones con márgenes por planta
    operationConfigsByPlant(plantId: Int!): [OperationWithConfigs!]!
  }

  input UpsertOperationConfigInput {
    plantId: Int!
    operationId: Int!
    customerTypeId: Int!
    companyId: Int          # null = config del tipo completo
    volumeRangeId: Int!
    margin: Float!
  }

  input CreateCompanyInput {
    name: String!
    classColor: String
    priceLink: String
    customerTypeId: Int!
  }

  input UpdateCompanyInput {
    name: String
    classColor: String
    priceLink: String
  }

  type Mutation {
    # Empresas
    createCompany(input: CreateCompanyInput!): Company!
    updateCompany(id: Int!, input: UpdateCompanyInput!): Company!
    deleteCompany(id: Int!): Boolean!

    # Configs de margen
    upsertOperationConfig(input: UpsertOperationConfigInput!): OperationConfig!

    # Bulk save — guarda múltiples configs a la vez
    upsertManyOperationConfigs(inputs: [UpsertOperationConfigInput!]!): [OperationConfig!]!
  }
`;
