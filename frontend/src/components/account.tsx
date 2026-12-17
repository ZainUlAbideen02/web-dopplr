import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Footer } from "./footer";
import { Navbar } from "./navbar";
import styles from "./account.module.css";

export function Account({ register = false, children }: { register?: boolean; children: React.ReactNode }) {
  return (
    <div className="shell">
      <Navbar />
      <main className={styles.account}>
        <div>
          <h1>{register ? <>Create <span>account</span></> : <>Sign <span>in</span></>}</h1>
          <p>{register ? "Save your predictions and revisit past analyses." : "Access your workspace and saved analyses."}</p>
          {children}
          <p>{register ? "Already registered?" : "New to DOPPLR?"}{" "}
            <Link href={register ? "/login" : "/register"}>
              {register ? "Sign in" : "Create account"} <ArrowUpRight size={15} />
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
