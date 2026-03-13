# Backend LaikTech — Configuración de Cotización

API GraphQL para gestionar la configuración de cotizaciones por planta, operación, tipo de cliente y rango de volumen.

---

## Tecnologías

| Herramienta | Versión |
|---|---|
| Node.js | v20 |
| TypeScript | ^5.3 |
| Apollo Server | ^4.10 |
| GraphQL | ^16.8 |
| Prisma ORM | ^5.10 |
| SQLite | (dev) |
| Nodemon | ^3.0 |

---

## Estructura del proyecto

```
backend-laikTech/
├── prisma/
│   ├── schema.prisma        # Modelos de base de datos
│   ├── seed.ts              # Datos iniciales
│   └── migrations/          # Historial de migraciones SQL
├── src/
│   ├── index.ts             # Entry point — Apollo Server
│   └── graphql/
│       ├── typeDefs.ts      # Schema GraphQL
│       └── resolvers.ts     # Queries y Mutations
├── .env                     # Variables de entorno (no commitear)
├── .gitignore
├── package.json
└── tsconfig.json
```

---

## Modelo de base de datos

```
Plant ──< OperationConfig
Operation ──< OperationConfig
CustomerType ──< Company
             └─< OperationConfig
Company ──< OperationConfig
VolumeRange ──< OperationConfig
```

### Entidades

| Modelo | Descripción |
|---|---|
| `Plant` | Planta/sede (ej. Perú) |
| `Operation` | Operación del sidebar (Precios Base, Waste, etc.) |
| `CustomerType` | Tipo de cliente (Tipo A, B, C, Sin tipo) |
| `Company` | Empresa específica dentro de un tipo de cliente |
| `VolumeRange` | Rango de volumen (300kg, 500kg, 1T … 30T) |
| `OperationConfig` | Margen (%) por combinación planta + operación + tipo + empresa + rango |

> `OperationConfig.companyId = null` → la config aplica al tipo de cliente completo.
> `OperationConfig.companyId = <id>` → la config es específica de una empresa (fila expandible).

### Regla de alerta

Si `margin <= 5%`, el campo `hasAlert` devuelve `true`. El frontend debe mostrar una alerta visual en esa celda.

---

## Instalación y ejecución

### 1. Clonar el repositorio

```bash
git clone <url-del-repo>
cd backend-laikTech
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

Crear el archivo `.env` en la raíz:

```env
DATABASE_URL="file:./dev.db"
```

> Para producción con PostgreSQL:
> ```env
> DATABASE_URL="postgresql://usuario:password@host:5432/nombre_db"
> ```
> Y cambiar `provider = "sqlite"` por `provider = "postgresql"` en `prisma/schema.prisma`.

### 4. Ejecutar migraciones

```bash
npx prisma migrate dev
```

Esto crea la base de datos SQLite (`prisma/dev.db`) y aplica todas las migraciones.

### 5. Cargar datos iniciales (seed)

```bash
npx prisma db seed
```

Carga:
- 1 planta: **Perú**
- 9 operaciones: Precio Base, Waste, Costos indirectos, Clientes, Comisiones, Tipos de cambio, Tasa financiera, Logística, Embalaje especial
- 4 tipos de cliente: Tipo A (15%), Tipo B (20%), Tipo C (25%), Sin tipo (30%)
- 3 empresas en Tipo A: KROWDY, DEVELOP INC, SONAR INC
- 8 rangos de volumen: 300kg, 500kg, 1T, 3T, 5T, 10T, 20T, 30T
- Márgenes con alertas activas: DEVELOP INC en 3T (1%), SONAR INC en 500kg (3%)

### 6. Iniciar el servidor

**Desarrollo (hot reload):**
```bash
npm run dev
```

**Producción:**
```bash
npm run build
npm start
```

El servidor queda disponible en: `http://localhost:4000`

---

## API GraphQL

El sandbox interactivo de Apollo está disponible en `http://localhost:4000` al iniciar en modo desarrollo.

### Queries principales

#### Obtener operaciones con márgenes por planta

```graphql
query OperationConfigsByPlant($plantId: Int!) {
  operationConfigsByPlant(plantId: $plantId) {
    operation {
      id
      name
      order
    }
    customerTypeConfigs {
      customerType {
        id
        name
        clientCount
        basePrice
      }
      configs {
        id
        margin
        hasAlert
        volumeRange { label valueKg }
      }
      companyConfigs {
        company {
          id
          name
          classColor
          priceLink
        }
        configs {
          id
          margin
          hasAlert
          volumeRange { label valueKg }
        }
      }
    }
  }
}
```

Variables:
```json
{ "plantId": 1 }
```

#### Listar plantas

```graphql
query {
  plants { id name country }
}
```

#### Tipos de cliente con empresas

```graphql
query {
  customerTypes {
    id name clientCount basePrice
    companies { id name classColor priceLink }
  }
}
```

#### Rangos de volumen

```graphql
query {
  volumeRanges { id label valueKg sortOrder }
}
```

---

### Mutations principales

#### Actualizar un margen individual

```graphql
mutation UpsertConfig($input: UpsertOperationConfigInput!) {
  upsertOperationConfig(input: $input) {
    id margin hasAlert
    customerType { name }
    company { name }
    volumeRange { label }
  }
}
```

Variables (tipo de cliente completo):
```json
{
  "input": {
    "plantId": 1,
    "operationId": 1,
    "customerTypeId": 1,
    "companyId": null,
    "volumeRangeId": 1,
    "margin": 10
  }
}
```

Variables (empresa específica):
```json
{
  "input": {
    "plantId": 1,
    "operationId": 1,
    "customerTypeId": 1,
    "companyId": 2,
    "volumeRangeId": 4,
    "margin": 2
  }
}
```

#### Guardar múltiples márgenes (bulk save)

```graphql
mutation UpsertMany($inputs: [UpsertOperationConfigInput!]!) {
  upsertManyOperationConfigs(inputs: $inputs) {
    id margin hasAlert
    volumeRange { label }
  }
}
```

Variables:
```json
{
  "inputs": [
    { "plantId": 1, "operationId": 1, "customerTypeId": 2, "companyId": null, "volumeRangeId": 1, "margin": 20 },
    { "plantId": 1, "operationId": 1, "customerTypeId": 2, "companyId": null, "volumeRangeId": 2, "margin": 4 }
  ]
}
```

#### Crear empresa

```graphql
mutation CreateCompany($input: CreateCompanyInput!) {
  createCompany(input: $input) {
    id name classColor priceLink
    customerType { name }
  }
}
```

Variables:
```json
{
  "input": {
    "name": "NUEVA EMPRESA",
    "classColor": "blue",
    "priceLink": "Por estructura",
    "customerTypeId": 1
  }
}
```

#### Actualizar empresa

```graphql
mutation UpdateCompany($id: Int!, $input: UpdateCompanyInput!) {
  updateCompany(id: $id, input: $input) {
    id name classColor priceLink
  }
}
```

Variables:
```json
{
  "id": 1,
  "input": { "priceLink": "No vincular" }
}
```

#### Eliminar empresa

```graphql
mutation DeleteCompany($id: Int!) {
  deleteCompany(id: $id)
}
```

Variables:
```json
{ "id": 4 }
```

---

## Scripts disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia en modo desarrollo con hot reload |
| `npm run build` | Compila TypeScript a `dist/` |
| `npm start` | Ejecuta el build compilado |
| `npx prisma migrate dev` | Aplica migraciones pendientes |
| `npx prisma db seed` | Carga datos iniciales |
| `npx prisma studio` | Abre el explorador visual de la DB |

---

## Convención Git

```
main
└── feature/margins       ← desarrollo activo
```

Para mantener el branch actualizado con `main`:

```bash
git fetch origin
git rebase origin/main
```

En caso de conflicto en `schema.graphql`:

1. Abrir el archivo y resolver manualmente los bloques `<<<<<<`
2. Verificar que el schema resultante sea válido (no rompa queries existentes)
3. Continuar el rebase:
   ```bash
   git add src/graphql/typeDefs.ts
   git rebase --continue
   ```
