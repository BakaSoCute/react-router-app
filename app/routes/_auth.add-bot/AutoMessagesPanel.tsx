import { useState } from "react";
import {
  AUTO_INTERVAL_MAX_SECONDS,
  AUTO_INTERVAL_MIN_SECONDS,
  AUTO_MESSAGES_MAX_PER_CHANNEL,
  CUSTOM_COMMAND_RESPONSE_MAX,
  type AutoMessageItem,
  type AutoResponseType,
  useCreateAutoMessageMutation,
  useDeleteAutoMessageMutation,
  useGetAutoMessagesQuery,
  usePatchAutoMessageMutation,
} from "~/api";
import { PanelSkeleton } from "~/components/dashboard/PanelSkeleton";
import {
  Button,
  Panel,
  Field,
  Input,
  Select,
  Textarea,
  Switch,
  Alert,
  EmptyState,
  useConfirm,
  useToast,
} from "~/components/ui";
import s from "./AutoMessagesPanel.module.css";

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
  return "Ошибка запроса";
}

const AUTO_RESPONSE_TYPE_OPTIONS: { value: AutoResponseType; label: string }[] = [
  { value: "chat", label: "Сообщение в чат" },
  { value: "announcement", label: "Announcement в чате" },
];

function minutesToSeconds(minutes: number): number | null {
  if (!Number.isFinite(minutes)) return null;
  const sec = Math.round(minutes * 60);
  if (sec < AUTO_INTERVAL_MIN_SECONDS || sec > AUTO_INTERVAL_MAX_SECONDS) return null;
  return sec;
}

type MessageRowProps = {
  channelId: string;
  item: AutoMessageItem;
  busy: boolean;
};

function MessageRow({ channelId, item, busy }: MessageRowProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(false);
  const [draftMessage, setDraftMessage] = useState(item.message);
  const [draftMinutes, setDraftMinutes] = useState(String(Math.round(item.intervalSeconds / 60)));
  const [draftEnabled, setDraftEnabled] = useState(item.enabled);
  const [draftLiveOnly, setDraftLiveOnly] = useState(item.liveOnly);
  const [draftMinLines, setDraftMinLines] = useState(String(item.minChatLines));
  const [draftResponseType, setDraftResponseType] = useState<AutoResponseType>(item.responseType ?? "chat");

  const [patchMessage, patchState] = usePatchAutoMessageMutation();
  const [deleteMessage, deleteState] = useDeleteAutoMessageMutation();
  const rowBusy = busy || patchState.isLoading || deleteState.isLoading;

  const save = async () => {
    const intervalSeconds = minutesToSeconds(Number.parseFloat(draftMinutes));
    const minChatLines = Number.parseInt(draftMinLines, 10);
    if (intervalSeconds == null || !Number.isFinite(minChatLines)) return;
    try {
      await patchMessage({
        channelId,
        messageId: item.id,
        message: draftMessage.trim(),
        intervalSeconds,
        enabled: draftEnabled,
        liveOnly: draftLiveOnly,
        minChatLines,
        responseType: draftResponseType,
      }).unwrap();
      setEditing(false);
      toast("Авто-сообщение сохранено", "success");
    } catch {
      /* RTK */
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: "Удалить авто-сообщение?",
      message: "Отменить действие нельзя.",
      confirmLabel: "Удалить",
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteMessage({ channelId, messageId: item.id }).unwrap();
      toast("Авто-сообщение удалено", "success");
    } catch {
      /* RTK */
    }
  };

  const toggle = async () => {
    try {
      await patchMessage({ channelId, messageId: item.id, enabled: !item.enabled }).unwrap();
    } catch {
      /* RTK */
    }
  };

  return (
    <div className={s.row}>
      <div className={s.rowHead}>
        <div>
          <p className={s.meta}>
            {item.enabled ? "Вкл" : "Выкл"} · каждые {Math.round(item.intervalSeconds / 60)} мин · отправок:{" "}
            {item.useCount}
            {item.liveOnly ? " · только в эфире" : ""}
            {item.minChatLines > 0 ? ` · мин. ${item.minChatLines} сообщ. в чате` : ""}
            {` · ${AUTO_RESPONSE_TYPE_OPTIONS.find((o) => o.value === (item.responseType ?? "chat"))?.label ?? item.responseType}`}
          </p>
        </div>
        <div className={s.rowActions}>
          <Button
            size="sm"
            disabled={rowBusy || editing}
            onClick={() => {
              setDraftMessage(item.message);
              setDraftMinutes(String(Math.round(item.intervalSeconds / 60)));
              setDraftEnabled(item.enabled);
              setDraftLiveOnly(item.liveOnly);
              setDraftMinLines(String(item.minChatLines));
              setDraftResponseType(item.responseType ?? "chat");
              setEditing(true);
            }}
          >
            Изменить
          </Button>
          <Button size="sm" disabled={rowBusy} onClick={() => void toggle()}>
            {item.enabled ? "Выключить" : "Включить"}
          </Button>
          <Button variant="danger" size="sm" disabled={rowBusy} onClick={() => void remove()}>
            Удалить
          </Button>
        </div>
      </div>

      {!editing ? (
        <p className={s.responsePreview}>{item.message}</p>
      ) : (
        <div className={s.editBlock}>
          <Field label="Текст">
            <Textarea
              value={draftMessage}
              maxLength={CUSTOM_COMMAND_RESPONSE_MAX}
              onChange={(e) => setDraftMessage(e.target.value)}
              disabled={rowBusy}
            />
          </Field>

          <div className={s.formRow}>
            <Field label="Интервал (мин)">
              <Input
                type="number"
                min={1}
                max={1440}
                value={draftMinutes}
                onChange={(e) => setDraftMinutes(e.target.value)}
                disabled={rowBusy}
              />
            </Field>
            <Field label="Мин. сообщений в чате">
              <Input
                type="number"
                min={0}
                max={500}
                value={draftMinLines}
                onChange={(e) => setDraftMinLines(e.target.value)}
                disabled={rowBusy}
              />
            </Field>
          </div>

          <div className={s.formRow}>
            <Switch checked={draftEnabled} onChange={setDraftEnabled} label="Включено" disabled={rowBusy} />
            <Switch checked={draftLiveOnly} onChange={setDraftLiveOnly} label="Только в эфире" disabled={rowBusy} />
          </div>

          <Field label="Тип отправки">
            <Select
              value={draftResponseType}
              onChange={(e) => setDraftResponseType(e.target.value as AutoResponseType)}
              disabled={rowBusy}
            >
              {AUTO_RESPONSE_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
          </Field>

          <div className={s.rowActions}>
            <Button
              variant="success"
              size="md"
              disabled={rowBusy || !draftMessage.trim()}
              onClick={() => void save()}
            >
              Сохранить
            </Button>
            <Button size="sm" disabled={rowBusy} onClick={() => setEditing(false)}>
              Отмена
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AutoMessagesPanel({ channelId, subscribed }: Props) {
  const { data, error, isLoading, isError } = useGetAutoMessagesQuery(channelId, {
    skip: !channelId || !subscribed,
  });
  const [createMessage, createState] = useCreateAutoMessageMutation();

  const [newMessage, setNewMessage] = useState("");
  const [newMinutes, setNewMinutes] = useState("15");
  const [newLiveOnly, setNewLiveOnly] = useState(true);
  const [newMinLines, setNewMinLines] = useState("0");
  const [newResponseType, setNewResponseType] = useState<AutoResponseType>("chat");

  const messages = data?.messages ?? [];
  const atLimit = messages.length >= AUTO_MESSAGES_MAX_PER_CHANNEL;

  const handleCreate = async () => {
    const intervalSeconds = minutesToSeconds(Number.parseFloat(newMinutes));
    const minChatLines = Number.parseInt(newMinLines, 10);
    const message = newMessage.trim();
    if (!message || intervalSeconds == null || !Number.isFinite(minChatLines)) return;
    try {
      await createMessage({
        channelId,
        message,
        intervalSeconds,
        enabled: true,
        liveOnly: newLiveOnly,
        minChatLines,
        responseType: newResponseType,
      }).unwrap();
      setNewMessage("");
      setNewMinutes("15");
      setNewMinLines("0");
    } catch {
      /* RTK */
    }
  };

  if (!subscribed) return null;

  if (isLoading && !data) {
    return <PanelSkeleton title="Авто-сообщения" rows={3} />;
  }

  if (isError || !data?.success) {
    return (
      <Panel title="Авто-сообщения">
        <Alert tone="danger" live>{pickFetchError(error)}</Alert>
      </Panel>
    );
  }

  return (
    <Panel
      id="auto-messages"
      title="Авто-сообщения"
      description="Периодическая отправка текста в чат (1–1440 мин). Поддерживаются те же переменные, что у команд. Модуль включается в «Модулях чата»."
      className={s.panelGap}
    >
      {messages.length > 0 ? (
        <div className={s.list}>
          {messages.map((item) => (
            <MessageRow key={item.id} channelId={channelId} item={item} busy={createState.isLoading} />
          ))}
        </div>
      ) : (
        <EmptyState title="Нет авто-сообщений" />
      )}

      {!atLimit ? (
        <div className={s.form}>
          <p className={s.formTitle}>Новое авто-сообщение</p>

          <Field label="Текст">
            <Textarea
              value={newMessage}
              maxLength={CUSTOM_COMMAND_RESPONSE_MAX}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Не забудьте подписаться! $(channel)"
            />
          </Field>

          <div className={s.formRow}>
            <Field label="Интервал (мин)">
              <Input type="number" min={1} max={1440} value={newMinutes} onChange={(e) => setNewMinutes(e.target.value)} />
            </Field>
            <Field label="Мин. сообщений в чате">
              <Input type="number" min={0} max={500} value={newMinLines} onChange={(e) => setNewMinLines(e.target.value)} />
            </Field>
          </div>

          <div className={s.formRow}>
            <Switch checked={newLiveOnly} onChange={setNewLiveOnly} label="Только в эфире" />
          </div>

          <Field label="Тип отправки">
            <Select value={newResponseType} onChange={(e) => setNewResponseType(e.target.value as AutoResponseType)}>
              {AUTO_RESPONSE_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
          </Field>

          <Button
            variant="success"
            size="md"
            loading={createState.isLoading}
            disabled={!newMessage.trim()}
            onClick={() => void handleCreate()}
          >
            Добавить
          </Button>

          {createState.isError && (
            <Alert tone="danger" live>{pickFetchError(createState.error)}</Alert>
          )}
        </div>
      ) : (
        <Alert tone="info">Лимит {AUTO_MESSAGES_MAX_PER_CHANNEL} авто-сообщений.</Alert>
      )}
    </Panel>
  );
}