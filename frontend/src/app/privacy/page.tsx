import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function PrivacyPolicyPage() {
  return (
    <>
      <SiteHeader />
      <main className="legal-page">
        <p className="eyebrow">BookStore information</p>
        <h1>Privacy Policy</h1>
        <p>
          This page is a placeholder. The bookstore privacy policy has not been
          provided or published yet.
        </p>
        <Link className="landing-button landing-button-primary" href="/#home">
          Return to BookStore
        </Link>
      </main>
    </>
  );
}
