# Database

## Entities

- Profile
- Category
- Book
- Cart
- CartItem
- Order
- OrderItem

## Integrity rules

- Category names and slugs are unique.
- Book ISBN values are unique when present.
- Book prices and stock cannot be negative.
- Cart quantities must be positive.
- A cart can contain only one cart item per book.
- Order item quantities and snapshots must be positive and non-negative.
- Orders use database transactions and row locking during checkout.
- Historical orders retain book title, author, and price snapshots.
- Books with order history are archived rather than deleted.
