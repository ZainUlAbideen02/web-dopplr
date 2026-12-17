import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export default function RegisterPage() {
  return (
    <div className="shell">
      <Navbar />
      <main className="container page">
        <div className="eyebrow">Account access</div>
        <h1>Create account</h1>
        <div className="phase-panel">
          <p className="page-copy">Registration will be implemented with server-side validation and Argon2id hashing in Phase 2.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
