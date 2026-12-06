import { useState } from "react";
import { useGetChatModulesQuery, usePatchChatModuleMutation } from "~/api";
import { PanelSkeleton } from "~/components/dashboard/PanelSkeleton";
import { Panel, Switch, Code, Alert } from "~/components/ui";
import s from "./ChatModulesPanel.module.css";

type Props = {
  channelId: string;
  /** Модули настраиваются только пока канал подписан на бот-сервер */
  subscribed: boolean;
};

function pickFetchError(error: unknown): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: unknown }).data;
    if (data && typeof data === "object") {
      const d = data as { message?: string; error?: string };
      if (d.message) return String(d.message);
      if (d.error) return String(d.error);
    }
  }
  return "Не удалось загрузить модули";
}

export function ChatModulesPanel({ channelId, subscribed }: Props) {
  const { data, error, isLoading, isError } = useGetChatModulesQuery(channelId, {
    skip: !channelId || !subscribed,
  });
  const [patchModule] = usePatchChatModuleMutation();
  const [patchingModuleId, setPatchingModuleId] = useState<string | null>(null);

  if (!subscribed) {
    return (
      <Panel
        title="Модули чата"
        description="После подключения бота к каналу здесь можно включать и отключать интерактивные функции по отдельности."
      />
    );
  }

  if (isLoading && !data) {
    return <PanelSkeleton title="Модули чата" rows={4} />;
  }

  if (isError || !data?.success) {
    return (
      <Panel title="Модули чата">
        <Alert tone="danger">{pickFetchError(error)}</Alert>
      </Panel>
    );
  }

  return (
    <Panel
      title="Модули чата"
      description={
        <>
          Включайте и отключайте интерактив по каналу. Управление командами{" "}
          <Code>!baka on</Code> / <Code>!baka off</Code> и <Code>!timer</Code>{" "}
          остаются в чате и не зависят от этих переключателей.
        </>
      }
    >
      <div className={s.list}>
        {data.modules.map((mod) => (
          <div key={mod.id} className={s.row}>
            <div className={s.meta}>
              <p className={s.desc}>{mod.description}</p>
            </div>
            <Switch
              checked={mod.enabled}
              onChange={(checked) => {
                setPatchingModuleId(mod.id);
                void patchModule({
                  channelId,
                  moduleId: mod.id,
                  enabled: checked,
                })
                  .unwrap()
                  .finally(() => setPatchingModuleId(null));
              }}
              label={mod.title}
              disabled={patchingModuleId !== null}
            />
          </div>
        ))}
      </div>
    </Panel>
  );
}