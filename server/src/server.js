import 'dotenv/config';
import app from './app.js';
import { getJwtSecret } from './config/auth.js';
import { connectDatabase } from './config/database.js';

const port = Number(process.env.PORT || 5000);

async function startServer() {
  getJwtSecret();
  await connectDatabase();

  app.listen(port, () => {
    console.log(`Student Management API listening on port ${port}.`);
  });
}

startServer().catch((error) => {
  console.error('Could not start the API server:', error);
  process.exitCode = 1;
});
