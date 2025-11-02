import { Link } from "react-router-dom";
import styles from "./Button.module.css";

type Variant = "primary" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg";

interface BaseProps {
  variant?: Variant;
  size?: Size;
  full?: boolean;
  className?: string;
  children: React.ReactNode;
}

type ButtonProps = BaseProps & React.ButtonHTMLAttributes<HTMLButtonElement> & {
  to?: never;
};

type LinkButtonProps = BaseProps & {
  to: string;
} & React.AnchorHTMLAttributes<HTMLAnchorElement>;

export function Button(props: ButtonProps | LinkButtonProps) {
  const { variant = "primary", size = "md", full, className, children } = props;
  const cls = [styles.root, styles[variant], size !== "md" ? styles[size] : "", full ? styles.full : "", className ?? ""].join(" ").trim();

  if ("to" in props && props.to) {
    const { to, ...rest } = props;
    return (
      <Link to={to} className={cls} {...(rest as any)}>
        {children}
      </Link>
    );
  }

  const { to: _omit, ...btnProps } = props as ButtonProps;
  return (
    <button className={cls} {...btnProps}>
      {children}
    </button>
  );
}


