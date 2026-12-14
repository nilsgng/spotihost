import React from "react";
import { NavLink } from "react-router-dom";
import LoginButton from "../blocks/LoginButton";
import SearchBar from "../ui/SearchBar";
import { useHealth } from "../../hooks/useHealth";
import styles from "./Navbar.module.scss";

const Navbar: React.FC = () => {
  const { isBackendReachable, loading } = useHealth();

  return (
    <nav className={`${styles.navbar} d-none d-md-flex`}>
      <NavLink className="navbar-brand" to="/dashboard">
        SpotiHost
      </NavLink>
      <div className={styles.links}>
        <NavLink
          className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          to="/dashboard"
        >
          Dashboard
        </NavLink>
        <NavLink
          className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          to="/top"
        >
          Top
        </NavLink>

        <NavLink
          className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          to="/analytics"
        >
          Analytics
        </NavLink>
      </div>
      <div className={styles.search}>
        <SearchBar />
      </div>
      <div className="d-flex align-items-center">
        {!loading && isBackendReachable && <LoginButton />}
      </div>
    </nav>
  );
};

export default Navbar;
