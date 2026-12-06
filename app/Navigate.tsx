import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router";
import { useAppSelector } from "./store/hooks";
import { selectLogin } from "./features/account/accountSlice";
import { useGetAdminMeQuery } from "./api/api";
import {
  IconBot,
  IconClose,
  IconHome,
  IconLogin,
  IconLogout,
  IconMenu,
  IconShield,
  IconSparkle,
  IconUser,
} from "./components/icons";
import { Button } from "./components/ui";
import s from "./Navigate.module.css";

function navClass(isActive: boolean): string {
  return isActive ? `${s.nav} ${s.navActive}` : s.nav;
}

type NavigationProps = {
  isNavigating?: boolean;
};

export const Navigation = ({ isNavigating = false }: NavigationProps) => {
  const isLoggedIn = useAppSelector(selectLogin);
  const { data: adminMe } = useGetAdminMeQuery(undefined, { skip: !isLoggedIn });
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const firstNavRef = useRef<HTMLAnchorElement>(null);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // Focus trap + Escape key + body scroll lock
  useEffect(() => {
    if (!menuOpen) return;

    // Focus the first NavLink when menu opens
    firstNavRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMenu();
        menuBtnRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [menuOpen, closeMenu]);

  return (
    <header className={s.header}>
      {/* Skip-link for keyboard users */}
      <a className={s.skipLink} href="#main-content">
        К содержимому
      </a>

      {isNavigating ? (
        <div className={s.navProgress} role="progressbar" aria-label="Загрузка страницы" />
      ) : null}

      <NavLink to="/" className={s.brand} onClick={closeMenu}>
        <IconSparkle className={s.brandIcon} size={20} />
        <span>TsundereChanAI</span>
      </NavLink>

      <button
        ref={menuBtnRef}
        type="button"
        className={s.menuBtn}
        aria-label={menuOpen ? "Закрыть меню" : "Открыть меню"}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((v) => !v)}
      >
        {menuOpen ? <IconClose size={22} /> : <IconMenu size={22} />}
      </button>

      {/* Overlay backdrop — closes menu on click */}
      {menuOpen ? (
        <div className={s.overlay} onClick={closeMenu} aria-hidden="true" />
      ) : null}

      <nav
        className={menuOpen ? `${s.navWrap} ${s.navWrapOpen}` : s.navWrap}
        aria-label="Основная навигация"
      >
        <NavLink
          ref={firstNavRef}
          className={({ isActive }) => navClass(isActive)}
          to="/"
          onClick={closeMenu}
        >
          <IconHome size={16} />
          Главная
        </NavLink>
        <NavLink
          className={({ isActive }) => navClass(isActive)}
          to="/channels"
          onClick={closeMenu}
        >
          <IconBot size={16} />
          Каналы и бот
        </NavLink>
        {adminMe?.isAdmin ? (
          <NavLink
            className={({ isActive }) => navClass(isActive)}
            to="/admin"
            onClick={closeMenu}
          >
            <IconShield size={16} />
            Админ
          </NavLink>
        ) : null}
        <NavLink
          className={({ isActive }) => navClass(isActive)}
          to="/profile"
          onClick={closeMenu}
        >
          <IconUser size={16} />
          Профиль
        </NavLink>
        {isLoggedIn ? (
          <Button
            variant="ghost"
            size="sm"
            icon={<IconLogout size={16} />}
            onClick={() => {
              closeMenu();
              navigate("/logout");
            }}
          >
            Выйти
          </Button>
        ) : (
          <Button
            variant="primary"
            size="sm"
            icon={<IconLogin size={16} />}
            onClick={() => {
              closeMenu();
              navigate("/login");
            }}
          >
            Войти
          </Button>
        )}
      </nav>
    </header>
  );
};