import { NavLink, Outlet } from "react-router-dom";

import styles from "./MainLayout.module.css";

const links = [
  { to: "/", label: "Home" },
  { to: "/identity", label: "Identity" },
  { to: "/campaigns", label: "Campaigns" },
  { to: "/donate", label: "Donate" },
  { to: "/dashboard", label: "Dashboard" },
];

export function MainLayout() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className="container" style={{display:'flex',alignItems:'center',justifyContent:'space-between',height:'100%'}}>
          <div className={styles.brand}>Anonymous Donations</div>
          <nav className={styles.nav}>
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive ? styles.active : ""}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}

