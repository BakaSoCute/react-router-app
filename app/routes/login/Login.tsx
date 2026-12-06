import { Button } from "~/components/ui";
import { IconTwitch } from "~/components/icons";
import { redirectToTwitchLogin } from "~/lib/twitch-login";
import { useState } from "react";

export const Login = () => {
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = () => {
    if (isPending) return;
    setIsPending(true);
    redirectToTwitchLogin();
  };

  return (
    <main
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        padding: "2rem",
        flexDirection: "column",
        gap: "1.25rem",
        maxWidth: "400px",
        margin: "0 auto",
        textAlign: "center",
      }}
    >
      <h1>Вход в TsundereChanAI</h1>
      <p>
        Авторизуйтесь через Twitch, чтобы подключать бота к каналу, управлять статусом и настройками.
      </p>
      <Button
        variant="primary"
        size="lg"
        loading={isPending}
        icon={<IconTwitch size={20} />}
        onClick={handleSubmit}
      >
        {isPending ? "Перенаправление…" : "Войти через Twitch"}
      </Button>
    </main>
  );
};