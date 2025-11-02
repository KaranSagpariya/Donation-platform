import { Button } from "./ui/Button";
import styles from "./Hero.module.css";

export function Hero() {
  return (
    <div className={`container ${styles.hero}`}>
      <div className={styles.left}>
        <div className={styles.badge}>🔒 Blockchain Verified • Fully Private • Non‑Custodial</div>
        <h1 className={styles.title}>
          Donate <span className={styles.titleAccent}>Anonymously</span> with Zero‑Knowledge Privacy
        </h1>
        <p className={styles.subtitle}>
          Contribute without revealing your identity or donation amount. Your proof of legitimacy is verified cryptographically using modern zero‑knowledge techniques—completely private, verifiably legitimate.
        </p>
        <div className={styles.cta}>
          <Button to="/donate" variant="primary" size="lg">Start Donating</Button>
          <Button to="/identity" variant="secondary" size="lg">How It Works</Button>
        </div>
      </div>
      <div className={styles.right}>
        <div className={styles.art}>
          <svg className={styles.chip} viewBox="0 0 600 600" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#7c3aed" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>
            <g opacity="0.8">
              <rect x="180" y="180" width="240" height="240" rx="32" stroke="url(#g1)" strokeWidth="3" fill="rgba(255,255,255,0.5)"/>
              <rect x="210" y="210" width="180" height="180" rx="24" stroke="#7c3aed" strokeOpacity="0.6" strokeWidth="2" fill="none" />
              <rect x="240" y="240" width="120" height="120" rx="20" stroke="#10b981" strokeOpacity="0.7" strokeWidth="2" fill="none" />
              <circle cx="300" cy="300" r="48" fill="url(#g1)"/>
              <path d="M300 268c-10 0-18 8-18 18v20c0 10 8 18 18 18s18-8 18-18v-20c0-10-8-18-18-18z" fill="rgba(255,255,255,0.9)"/>
            </g>
          </svg>
          <div className={styles.grid} />
        </div>
      </div>
    </div>
  );
}


