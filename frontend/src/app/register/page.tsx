import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function RegisterPage() {
  return (
    <main>
      <header className="site-header">
        <Link className="brand" href="/">BookStore</Link>
      </header>
      <AuthForm initialMode="signup" />
    </main>
  );
}
