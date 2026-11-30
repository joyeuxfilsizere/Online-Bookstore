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

For book-cover images, use Supabase Storage:

1. Create a public `book-covers` bucket.
2. Upload optimized images.
3. Store the public storage URL in `Book.cover_url`.

## Netlify frontend

The root `netlify.toml` configures Netlify to build the Next.js app from `frontend/`. Netlify's Next.js OpenNext adapter handles App Router pages and server rendering automatically; do not set a static publish directory.

1. Deploy the Django API and PostgreSQL database to a separate host that supports a persistent database and long-running Python processes. Netlify will host the frontend, not this Django service.
2. In Netlify, import the GitHub repository. The build base and command are configured in `netlify.toml`.
3. Add these environment variables to the Netlify site:

```text
NEXT_PUBLIC_API_URL=https://<backend-host>/api
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

4. Add the deployed Netlify site URL (and any custom domain) to Supabase's allowed redirect URLs. Set the Supabase Site URL to the production frontend URL.
5. Add the Netlify production origin to Django's `CORS_ALLOWED_ORIGINS`.

`NEXT_PUBLIC_*` values are included in the frontend at build time. Add them before the first deploy, then trigger a new deploy after changing them.

## Pre-launch checklist

- Run migrations and load production-safe data.
- Verify TLS and HTTPS redirects.
- Restrict Django `ALLOWED_HOSTS`.
- Verify Supabase issuer and audience values.
- Confirm no seed credentials or service-role keys are committed.
- Test public catalogue, sign-in, cart, checkout, order history, and admin access.
