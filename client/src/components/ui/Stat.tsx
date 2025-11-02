import styles from "./Stat.module.css";

interface StatProps {
  label: string;
  value: string | number;
  hint?: string;
  className?: string;
}

export function Stat({ label, value, hint, className }: StatProps) {
  return (
    <div className={[styles.root, className ?? ""].join(" ").trim()}>
      <div className={styles.label}>{label}</div>
      <div className={styles.value}>{value}</div>
      {hint ? <div className={styles.hint}>{hint}</div> : null}
    </div>
  );
}


