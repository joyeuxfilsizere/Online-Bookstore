# API overview

Base URL: `/api`

## Public endpoints

- `GET /categories/`
- `GET /books/`
- `GET /books/best-sellers/` (top books by quantity in paid, processing, shipped, and completed orders)
- `GET /books/<id>/`
- `GET /books/` supports `search` and `category` query parameters.

## Authenticated endpoints

Every protected request requires:

```text
Authorization: Bearer <supabase-access-token>
```

- `GET/PATCH /profile/`
- `GET /cart/`
- `POST /cart/items/`
- `PATCH/DELETE /cart/items/<id>/`
- `POST /checkout/`
- `GET /orders/`
- `GET /orders/<id>/`

## Admin endpoints

- `POST/PATCH/DELETE /categories/<id>/`
- `POST /books/`
- `POST /book-covers/` with a multipart `file` field (JPEG, PNG, or WebP up to 5 MB)
- `PATCH/DELETE /books/<id>/`
- `PATCH /orders/<id>/` with a valid status
- `GET /admin/analytics/`

## Order statuses

`pending`, `paid`, `processing`, `shipped`, `completed`, `cancelled`
