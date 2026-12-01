# Deployment

## Django backend

Deploy `backend/` to a Python host that supports a long-running WSGI process.

Required environment variables:

```text
DJANGO_SECRET_KEY
DJANGO_DEBUG=false
DJANGO_ALLOWED_HOSTS=<backend-host>
POSTGRES_DB
POSTGRES_USER
POSTGRES_PASSWORD
POSTGRES_HOST
POSTGRES_PORT
SUPABASE_URL
SUPABASE_JWT_AUDIENCE=authenticated
SUPABASE_JWT_ISSUER=<supabase-url>/auth/v1
CORS_ALLOWED_ORIGINS=<frontend-origin>
FRONTEND_URL=<frontend-origin>
SECURE_SSL_REDIRECT=true
```

Run migrations during release:

```powershell
python manage.py migrate --noinput
python manage.py collectstatic --noinput
gunicorn bookstore.wsgi:application --bind 0.0.0.0:8000
```

The container build in `backend/Dockerfile` automatically applies migrations when it starts.

## Full deployment: Netlify and Render

For a no-cost demo, use Netlify for the frontend, a Render Free web service for Django, and the PostgreSQL database in your existing Supabase project. Do not use Render Free Postgres for lasting data: it expires after 30 days. Supabase Free projects can pause after a period of low activity, and Render Free web services sleep after 15 minutes without traffic; the first request after sleep can take about a minute.

### 1. Get Supabase database connection details

1. In your Supabase project, click **Connect** and choose **Session pooler**. Render Free uses an IPv4-only network, so use the session pooler rather than the direct database connection.
2. From the connection string, note the host, port (`5432`), database name (`postgres`), and username (usually `postgres.<project-ref>`). Get or reset the database password in Supabase if needed.
3. Keep the database password private. It is not the Supabase anon key or service-role key.

### 2. Deploy the Django API

1. In Render, create a **Web Service** from the GitHub repository and select the `main` branch.
2. Choose the **Free** instance plan. Set **Root Directory** to `backend`, **Language** to **Docker**, and **Dockerfile Path** to `Dockerfile`.
3. Set **Health Check Path** to `/health/`. The Dockerfile runs migrations and starts Gunicorn on Render's `PORT` (or port `8000` locally).
4. Add these environment variables to the service:

   | Key | Value |
   | --- | --- |
   | `DJANGO_SECRET_KEY` | Generate a new secret in Render |
   | `DJANGO_DEBUG` | `false` |
   | `DJANGO_ALLOWED_HOSTS` | `<api-service>.onrender.com` |
   | `SECURE_SSL_REDIRECT` | `true` |
   | `POSTGRES_DB` | `postgres` |
   | `POSTGRES_USER` | Supabase session-pooler username |
   | `POSTGRES_PASSWORD` | Supabase database password |
   | `POSTGRES_HOST` | Supabase session-pooler host |
   | `POSTGRES_PORT` | `5432` |
   | `PGSSLMODE` | `require` |
   | `SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase server-side service-role/secret key; never expose it to the frontend |
   | `SUPABASE_STORAGE_BUCKET` | `book-covers` |
   | `SUPABASE_JWT_AUDIENCE` | `authenticated` |
   | `SUPABASE_JWT_ISSUER` | `https://<project-ref>.supabase.co/auth/v1` |
   | `CORS_ALLOWED_ORIGINS` | Set to the Netlify site origin in step 4 |
   | `FRONTEND_URL` | Set to the Netlify site URL in step 4 |

5. Deploy the service and wait for it to become healthy. Verify `https://<api-service>.onrender.com/health/` returns `{"status":"ok"}`. The API base URL is `https://<api-service>.onrender.com/api`.

### 3. Deploy the Next.js frontend

1. In Netlify, choose **Add new project → Import an existing project** and connect the GitHub repository.
2. The root [`netlify.toml`](../netlify.toml) sets `frontend` as the base directory and `npm run build` as the build command. Netlify's [Next.js adapter](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/) handles App Router rendering; leave the publish directory unset.
3. Add these site environment variables before deploying:

   | Key | Value |
   | --- | --- |
   | `NEXT_PUBLIC_API_URL` | `https://<api-service>.onrender.com/api` |
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/publishable key |
   | `NEXT_PUBLIC_CONTACT_EMAIL` | Optional bookstore contact email |
   | `NEXT_PUBLIC_CONTACT_PHONE` | Optional bookstore contact phone |
   | `NEXT_PUBLIC_INSTAGRAM_URL` | Optional Instagram profile URL |
   | `NEXT_PUBLIC_FACEBOOK_URL` | Optional Facebook profile URL |

4. Deploy the site and note its production URL, such as `https://<site>.netlify.app`. These `NEXT_PUBLIC_*` values are compiled into the frontend, so redeploy after changing them.

### 4. Connect the services and configure Auth

1. In Render, set `CORS_ALLOWED_ORIGINS` to the exact Netlify origin (no trailing slash), for example `https://<site>.netlify.app`. Set `FRONTEND_URL` to the same value and redeploy the API.
2. In Supabase **Authentication → URL Configuration**, set **Site URL** to the Netlify production URL and add that URL to the allowed redirect URLs. Add preview URLs only if you intend to use them; see the [Supabase redirect URL guide](https://supabase.com/docs/guides/auth/redirect-urls).
3. Keep the Google provider's authorized redirect URI pointed at Supabase: `https://<project-ref>.supabase.co/auth/v1/callback`. Do not replace it with the Netlify URL.
4. If using a custom Netlify domain, add it to Supabase's allowed redirect URLs and Django's `CORS_ALLOWED_ORIGINS` as well.

### 5. Add demo books and verify the live storefront

The Render Free service does not provide Shell access. If the Supabase database has no books, run the fixture from your local backend environment once, with the Supabase session-pooler values from step 1 set as `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD`, plus `PGSSLMODE=require`:

```powershell
$env:POSTGRES_HOST = '<session-pooler-host>'
$env:POSTGRES_PORT = '5432'
$env:POSTGRES_DB = 'postgres'
$env:POSTGRES_USER = 'postgres.<project-ref>'
$env:POSTGRES_PASSWORD = '<database-password>'
$env:PGSSLMODE = 'require'
python manage.py loaddata api/fixtures/sample_data.json
```

Replace the placeholders with the values from Supabase **Connect → Session pooler**, then run from the `backend` directory using the project's Python environment. Do not run it again if the catalogue is already populated. Keep the production database password in your local environment only; do not commit it or send it in chat.

1. Open the Netlify production URL. The catalogue should load from the Render API.
2. Register a test account, confirm the email, then sign in. Test Google sign-in too if configured.
3. Add a book. Confirm the cart badge updates and the right-side cart drawer shows the item.
4. Complete checkout and verify the drawer shows the order confirmation. Check the order in order history.

If the catalogue fails, verify `NEXT_PUBLIC_API_URL` points to the Render API (not localhost). For browser CORS errors, check the exact Netlify origin in Render's `CORS_ALLOWED_ORIGINS`. For database errors, verify the session-pooler host and username, database password, and `PGSSLMODE`. For auth errors, verify the Render `SUPABASE_URL`, issuer, and audience.

## PostgreSQL

Use a managed PostgreSQL database or the included Docker Compose PostgreSQL service for local development. Never use SQLite for production.

Docker Compose defaults `SECURE_SSL_REDIRECT` to `false` for local HTTP development. Set it to `true` when the backend is served over HTTPS.
The Compose backend loads Django and Supabase settings from `backend/.env`; database connection settings are overridden for the Compose network.

## Supabase

1. Create an Auth project.
2. Enable email confirmation and configure SMTP so signup confirmation emails can be delivered.
3. Configure Google as an Auth provider with a Google OAuth client. Set its authorized redirect URI to `https://<project-ref>.supabase.co/auth/v1/callback`.
4. Add the local and production frontend URLs to the Auth redirect URL allowlist. Signup confirmation and Google sign-in return to the frontend origin.
5. Set the project URL and anon key as Next.js public environment variables.
6. Keep service-role keys out of the frontend.
7. Create an administrator profile in Django Admin.

The frontend's `/oauth/consent` route starts Google sign-in; the callback is handled by Supabase and returns users to the frontend origin.

Book-cover uploads use Supabase Storage:

1. Create a public `book-covers` bucket.
2. Set `SUPABASE_STORAGE_BUCKET=book-covers` and the Supabase service-role/secret key on the Django API service only.
3. Admins upload JPEG, PNG, or WebP covers (up to 5 MB) through the Django API. The API validates the admin token and stores the public URL in `Book.cover_url`.
4. Never add the service-role key to Netlify or any `NEXT_PUBLIC_*` frontend variable.

## Netlify frontend reference

The deployment steps above configure the root `netlify.toml`, Netlify environment variables, and production origins. `NEXT_PUBLIC_*` values are included in the frontend at build time.

## Pre-launch checklist

- Run migrations and load production-safe data.
- Verify TLS and HTTPS redirects.
- Restrict Django `ALLOWED_HOSTS`.
- Verify Supabase issuer and audience values.
- Confirm no seed credentials or service-role keys are committed.
- Test public catalogue, sign-in, cart, checkout, order history, and admin access.
