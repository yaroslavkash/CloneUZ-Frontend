import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserRound, ChevronDown, Menu, X, LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import "./Header.css";

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = async () => {
    await logout();
    closeMenu();
    navigate("/");
  };

  return (
    <header className="header">
      <Link to="/" className="logo" onClick={closeMenu}>
        <img src="/images/newlogo/logo.svg" alt="Strimko" className="logo-img" />
      </Link>

      <nav
        className={`navigation ${menuOpen ? "navigation--open" : ""}`}
        aria-label="Головна навігація"
      >
        <Link to="/#directions" onClick={closeMenu}>Напрямки</Link>
        <Link to="/#passengers" onClick={closeMenu}>Пасажирам</Link>
        <Link to="/about" onClick={closeMenu}>Про нас</Link>
      </nav>

      <div className="header-right">
        <button className="language-button" type="button" aria-label="Мова: українська">
          УКР <ChevronDown size={14} />
        </button>

        {isAuthenticated ? (
          <div className="user-menu">
            <Link
              to="/account"
              className="login-button user-profile-link"
              onClick={closeMenu}
            >
              <UserRound size={17} />
              <span>{user?.firstName}</span>
            </Link>

            <button
              className="login-button logout-button"
              type="button"
              onClick={handleLogout}
            >
              <LogOut size={17} />
              <span>Вийти</span>
            </button>
          </div>
        ) : (
          <Link to="/login" className="login-button" onClick={closeMenu}>
            <UserRound size={17} />
            <span>Увійти</span>
          </Link>
        )}

        <button
          className="mobile-menu-button"
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label={menuOpen ? "Закрити меню" : "Відкрити меню"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </div>
    </header>
  );
}

export default Header;