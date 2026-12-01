# BookStore

Full-stack online bookstore built with Next.js, Django REST Framework, PostgreSQL, and Supabase Auth.

## Local development

### 1. Start PostgreSQL

```powershell
docker compose up -d postgres
```

### 2. Configure and run Django

```powershell
cd backend
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py loaddata api/fixtures/sample_data.json
.\.venv\Scripts\python.exe manage.py runserver
```

The API runs at `http://127.0.0.1:8000/api/`.

### 3. Configure and run Next.js

```powershell
cd frontend
Copy-Item .env.example .env.local
npm install
npm run dev
```

The frontend runs at `http://localhost:3000`.

## Supabase setup

1. Create a Supabase project.
2. In **Authentication → Providers**, ensure Email is enabled. Enable email confirmation and configure SMTP for confirmation email delivery.
3. To enable Google sign-in, create an OAuth client in Google Cloud, enable the Google provider in **Supabase → Authentication → Providers**, and enter the Google client ID and secret there. Set the authorized redirect URI in Google to `https://<project-ref>.supabase.co/auth/v1/callback`.
4. Add `http://localhost:3000` to Supabase's allowed redirect URLs; add the production frontend URL when deploying.
5. Set the project URL and anonymous key in `frontend/.env.local`.
   Optional contact details and social profile URLs can also be set there; leave them blank to show placeholders.
6. Set `SUPABASE_URL`, `SUPABASE_JWT_AUDIENCE`, and `SUPABASE_JWT_ISSUER` in `backend/.env`.
7. For admin cover uploads, create a public `book-covers` bucket in **Supabase → Storage**. Set `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_STORAGE_BUCKET=book-covers` in `backend/.env`. Keep the service-role key on the backend only; never use a `NEXT_PUBLIC_` variable for it.
8. Grant an account the admin role by following [Local admin access](#local-admin-access).
9. Customers receive an application profile automatically when they authenticate.

Email registration collects a full name and saves it to Supabase user metadata. Google sign-in uses the name and avatar from the Google profile; existing accounts without profile metadata fall back to the email name and initials.

If Google sign-in reports `Unsupported provider: provider is not enabled`, the Google provider is not enabled in the Supabase project or its OAuth client credentials are missing. Configure it in the Supabase dashboard; do not put the Google client secret in the frontend.

The frontend must send the Supabase access token as `Authorization: Bearer <token>`.
Open `http://localhost:3000/oauth/consent` to start Google sign-in directly.

Book covers are uploaded through the authenticated Django API to the public Supabase Storage bucket. The admin form accepts JPEG, PNG, and WebP files up to 5 MB.

## Local admin access

The storefront admin dashboard is the primary admin interface and uses the same Supabase sign-in as customers. The old Django admin URL redirects there. The Django admin panel remains available for setup and maintenance only.

1. Start the Docker Compose services from the repository root:

   ```powershell
   docker compose up --build -d
   ```

2. Sign in to the storefront with your Supabase account, then visit `http://localhost:3000/profile` once to create its Django profile. Saving your name there makes the profile easier to identify.
3. From the repository root, create a Django superuser for the same Docker PostgreSQL database:

   ```powershell
   docker compose exec backend python manage.py createsuperuser
   ```

   Enter a Django username, email, and password when prompted. These credentials are separate from your Supabase login.
4. Open `http://127.0.0.1:8000/django-admin/` and sign in with that Django superuser.
5. In **Profiles**, find your Supabase account by matching its user ID with the UID in **Supabase → Authentication → Users**. Change its role to `Admin` and save.
6. Open or reload `http://localhost:3000/admin` and sign in with your Supabase account. The same dashboard is opened by `http://127.0.0.1:8000/admin/`; only profiles with the `Admin` role can access it.

Do not add an admin role to the public registration form. Admin permissions are assigned by a trusted administrator.

## Docker

After creating `backend/.env`, start the complete stack:

```powershell
docker compose up --build
docker compose exec backend python manage.py loaddata api/fixtures/sample_data.json
```

Compose loads `backend/.env` into Django and overrides the database host for the Docker network. The fixture loads the sample catalogue for local development.

The backend health check is available at `http://127.0.0.1:8000/health/`.

## Deployment

See the [deployment guide](docs/DEPLOYMENT.md#netlify-frontend) for Netlify frontend setup. The Django API and PostgreSQL database must be hosted separately.

## Validation

```powershell
cd backend
$env:POSTGRES_HOST="sqlite"
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
.\.venv\Scripts\python.exe manage.py test api

cd ../frontend
npm run lint
npm run build
```
