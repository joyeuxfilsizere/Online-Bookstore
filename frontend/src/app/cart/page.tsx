import { CartContent } from "@/components/cart-content";
import { ProtectedPage } from "@/components/protected-page";

export default function CartPage() {
  return (
    <ProtectedPage>
      <main className="content-page">
        <h1>Shopping cart</h1>
        <CartContent />
      </main>
    </ProtectedPage>
  );
}
