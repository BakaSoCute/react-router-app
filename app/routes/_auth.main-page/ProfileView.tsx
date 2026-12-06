import { Link } from "react-router";
import { useAuth } from "~/hooks/useAuth";
import { Panel } from "~/components/ui";
import s from "./main-page.module.css";

const PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 96'%3E%3Ccircle cx='48' cy='48' r='48' fill='%2322232e'/%3E%3Ccircle cx='48' cy='34' r='15' fill='%23666'/%3E%3Cellipse cx='48' cy='78' rx='30' ry='20' fill='%23666'/%3E%3C/svg%3E";

export function ProfileView() {
  const { user } = useAuth();

  if (!user?.id) {
    return null;
  }

  return (
    <main className={s.wrap}>
      <Panel
        title="Ваш профиль"
        description="Проверяйте данные аккаунта и переходите к управлению ботом на выбранном канале."
      >
        <div className={s.profile}>
          <img
            src={user.profile_image_url}
            alt={user.display_name}
            onError={(e) => {
              (e.target as HTMLImageElement).src = PLACEHOLDER;
            }}
          />
          <p>
            <strong>ID:</strong> {user.id}
          </p>
          <p>
            <strong>Login:</strong> {user.login}
          </p>
          <p>
            <strong>Имя:</strong> {user.display_name}
          </p>
          <p>
            <strong>Email:</strong> {user.email || "не указан"}
          </p>
          <Link to="/channels" className={s.actionLink}>
            Открыть управление ботом
          </Link>
          <Link to="/logout" className={s.actionLink}>
            Выйти
          </Link>
        </div>
      </Panel>
    </main>
  );
}