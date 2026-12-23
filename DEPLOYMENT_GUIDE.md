# Deploy LabSlot to Vercel

## 1. Create an external MySQL database

Vercel serverless functions cannot connect reliably to `localhost` MySQL. Create a hosted MySQL database with one of:

- Railway MySQL
- Aiven MySQL
- TiDB Cloud
- PlanetScale

Keep these values:

- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`

## 2. Import the database

Import the SQL files with the provider's SQL console or MySQL client:

1. `database/schema.sql`
2. `database/indexes.sql`
3. `database/seed.sql`
4. `database/views.sql`
5. `database/triggers.sql`
6. `database/procedures.sql`

## 3. Deploy from Vercel

1. Open <https://vercel.com/new>.
2. Import `chandinihc/lab_slot`.
3. Keep the root directory as the repository root.
4. Vercel reads `vercel.json` automatically.
5. Add environment variables:

```text
DB_HOST=<host>
DB_PORT=3306
DB_USER=<username>
DB_PASSWORD=<password>
DB_NAME=labslot
JWT_SECRET=<long-random-secret>
JWT_EXPIRES_IN=1d
CORS_ORIGIN=<your-vercel-url>
NODE_ENV=production
```

Generate a JWT secret locally:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Set `CORS_ORIGIN` after the first deployment if it is not known in advance.

## 4. Verify

Open:

```text
https://<project>.vercel.app/api/health
```

The result must show success and `database: connected`.

## 5. Test

Open the Vercel application URL, sign in with a demo account, and verify:

- login
- dashboard statistics
- student booking
- faculty approval
- administrator management
