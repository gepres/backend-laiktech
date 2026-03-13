import express from 'express';
import cors from 'cors';
import { json } from 'body-parser';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { typeDefs } from './graphql/typeDefs';
import { resolvers } from './graphql/resolvers';

const PORT = parseInt(process.env.PORT ?? '4000', 10);

async function main() {
  const app = express();

  const server = new ApolloServer({ typeDefs, resolvers });
  await server.start();

  app.use('/graphql', cors<any>({ origin: '*' }), json(), expressMiddleware(server) as any);

  app.listen(PORT, () => {
    console.log(`🚀 Server listo en http://localhost:${PORT}/graphql`);
  });
}

main().catch((err) => {
  console.error('Error al iniciar el servidor:', err);
  process.exit(1);
});
