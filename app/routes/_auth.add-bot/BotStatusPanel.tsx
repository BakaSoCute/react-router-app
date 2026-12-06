import { useGetBotChannelStatusQuery } from "~/api";
import { PanelSkeleton } from "~/components/dashboard/PanelSkeleton";
import { Button, Panel, Badge, Alert } from "~/components/ui";
import { useAdaptivePolling } from "~/hooks/useAdaptivePolling";
import { useChannelStatusStream } from "~/hooks/useChannelStatusStream";
import { pickApiErrorMessage } from "~/lib/api-error-message";
import s from "./BotStatusPanel.module.css";

type Props = {
  channelId: string;
  /** Poll only when overview tab is active (default true). */
  pollActive?: boolean;
};

export function BotStatusPanel({ channelId, pollActive = true }: Props) {
  const { isStreamOpen } = useChannelStatusStream(channelId, { enabled: pollActive });
  const pollingInterval = useAdaptivePolling(pollActive && !isStreamOpen);

  const { data, error, isLoading, isFetching, isError, refetch } = useGetBotChannelStatusQuery(
    channelId,
    {
      skip: !channelId,
      pollingInterval,
      skipPollingIfUnfocused: true,
    }
  );

  if (isLoading && !data) {
    return <PanelSkeleton title="Статус бота" rows={3} />;
  }

  if (isError || !data) {
    return (
      <Panel title="Статус бота">
        <Alert
          tone="danger"
          live
          actions={
            <Button variant="secondary" size="sm" onClick={() => void refetch()}>
              Повторить
            </Button>
          }
        >
          {pickApiErrorMessage(error, "Не удалось загрузить статус бота")}
        </Alert>
        <p>Пока статус недоступен, подключение и отключение бота временно скрыты.</p>
      </Panel>
    );
  }

  const botAnswering =
    data.subscribed && data.eventsubConnected && data.botEnabled;

  return (
    <Panel title="Статус бота на канале">
      <div className={s.grid}>
        <div className={s.row}>
          <span className={s.label}>Подключение к боту</span>
          <span className={s.value}>
            {data.subscribed ? (
              data.eventsubConnected ? (
                <Badge tone="success" dot>
                  Канал в списке, EventSub активен
                </Badge>
              ) : (
                <Badge tone="warning" dot pulse>
                  Канал в списке, EventSub не готов
                </Badge>
              )
            ) : (
              <Badge tone="danger">Не подключён</Badge>
            )}
          </span>
        </div>

        <div className={s.row}>
          <span className={s.label}>Ответы в чате (!baka)</span>
          <span className={s.value}>
            {!data.subscribed ? (
              <span>Сначала подключите бота</span>
            ) : data.botEnabled ? (
              <Badge tone="success">Включена</Badge>
            ) : (
              <Badge tone="danger">Выключена (!baka off)</Badge>
            )}
          </span>
        </div>

        <div className={s.row}>
          <span className={s.label}>Стрим</span>
          <span className={s.value}>
            <Badge tone={data.streamLive ? "success" : "danger"}>
              {data.streamLive ? "В эфире" : "Не в эфире"}
            </Badge>
          </span>
        </div>
      </div>

      <p>
        {isStreamOpen
          ? "Обновление в реальном времени"
          : isFetching && !isLoading
            ? "Обновление…"
            : "Автообновление включено"}
        {botAnswering ? " · бот может отвечать в чате" : ""}
      </p>
    </Panel>
  );
}