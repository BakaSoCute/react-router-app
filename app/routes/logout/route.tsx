import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useAppDispatch } from "~/store/hooks";
import { logout, setLoggingOut } from "~/features/account/accountSlice";
import { api, useLogoutMutation } from "~/api/api";

export default function LogoutRoute() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [logoutMutation, { isLoading }] = useLogoutMutation();

  useEffect(() => {
    const performLogout = async () => {
      try {
        dispatch(setLoggingOut(true));

        try {
          await logoutMutation().unwrap();
        } catch (apiError) {
          console.warn("Logout endpoint недоступен или вернул ошибку:", apiError);
        }

        dispatch(logout());
        dispatch(api.util.resetApiState());

        await new Promise((resolve) => setTimeout(resolve, 100));

        navigate("/", { replace: true });
      } catch (error) {
        console.error("Ошибка при выходе:", error);
        dispatch(logout());
        dispatch(api.util.resetApiState());
        navigate("/", { replace: true });
      }
    };

    performLogout();
  }, [dispatch, navigate, logoutMutation]);

  return (
    <div className="app-loader" role="status" aria-live="polite" aria-label="Выход из системы">
      <span className="app-loader-spinner" aria-hidden="true" />
      <p className="app-loader-message">
        {isLoading ? "Очистка сессии…" : "Выход из системы…"}
      </p>
    </div>
  );
}