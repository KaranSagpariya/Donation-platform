import { Hero } from "../components/Hero";
import styles from "./HomePage.module.css";

export function HomePage() {
  return (
    <div className="bg-surface">
      <Hero />

      <section className={`container ${styles.section}`}>
        <div className={styles.featureGrid}>
          <div className={styles.feature}>
            <div className={styles.featureTitle}>Zero‑Knowledge Membership</div>
            <div className={styles.featureText}>
              Prove donor eligibility without revealing any part of your
              identity using Semaphore’s Groth16 proof system.
            </div>
          </div>
          <div className={styles.feature}>
            <div className={styles.featureTitle}>End‑to‑End Privacy</div>
            <div className={styles.featureText}>
              Identities never leave your device; only commitments and proofs
              are transmitted to the coordinator.
            </div>
          </div>
          <div className={styles.feature}>
            <div className={styles.featureTitle}>Verifiable Transparency</div>
            <div className={styles.featureText}>
              Auditable aggregates and nullifier checks ensure each donation is
              legitimate while preserving unlinkability.
            </div>
          </div>
          <div className={styles.feature}>
            <div className={styles.featureTitle}>Fast UX</div>
            <div className={styles.featureText}>
              Client‑side proof generation with local artifacts for a frictionless
              demo and classroom‑friendly showcase.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}


