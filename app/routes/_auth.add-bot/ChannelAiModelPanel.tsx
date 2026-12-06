import { useGetChannelAiModelQuery } from "~/api";
import { PanelSkeleton } from "~/components/dashboard/PanelSkeleton";
import { Alert, Panel } from "~/components/ui";

type Props = {
  channelId: string;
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
  return "Не удалось загрузить настройки модели";
}

/**
 * Read-only: model is fixed via server env (AI_DEFAULT_PROVIDER / AI_DEFAULT_MODEL).
 * Channel-level changes are disabled on BY VPS (DeepSeek-only).
 */
export function ChannelAiModelPanel({ channelId, subscribed }: Props) {
  const { data, error, isLoading, isError } = useGetChannelAiModelQuery(channelId, {
    skip: !channelId || !subscribed,
  });

  if (!subscribed) {
    return (
      <Panel title="AI-модель" description="Подключите бота, чтобы увидеть модель, заданную на сервере." />
    );
  }

  if (isLoading && !data) {
    return <PanelSkeleton title="AI-модель" rows={2} />;
  }

  if (isError || !data?.success) {
    return (
      <Panel title="AI-модель">
        <Alert tone="danger" live>{pickFetchError(error)}</Alert>
      </Panel>
    );
  }

  const catalogLabel =
    data.availableModels?.find((m) => m.provider === data.provider && m.model === data.model)?.label ??
    `${data.provider} / ${data.model}`;

  return (
    <Panel
      title="AI-модель"
      description="Модель задаётся на сервере и не меняется из панели (ограничение площадки / единый DeepSeek)."
    >
      <p style={{ margin: 0, fontSize: "var(--text-sm)", color: "var(--text-secondary)" }}>
        Текущая: <strong style={{ color: "var(--text-primary)" }}>{catalogLabel}</strong>
        {data.isDefault ? " · значение по умолчанию" : null}
      </p>
      <p style={{ margin: "0.25rem 0 0", fontSize: "var(--text-xs)", color: "var(--text-muted)" }}>
        {data.provider} / {data.model}
      </p>
    </Panel>
  );
}