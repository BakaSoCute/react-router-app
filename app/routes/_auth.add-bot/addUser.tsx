import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  useAddBotToChannelMutation,
  useGetBotChannelStatusQuery,
  useGetChannelEligibilityQuery,
  useGetDashboardBootstrapQuery,
  useRemoveBotFromChannelMutation,
  type ChannelEligibilityResponse,
} from "~/api/api";
import { useAuth } from "~/hooks/useAuth";
import { pickApiErrorMessage } from "~/lib/api-error-message";
import { perfMark, perfMeasure } from "~/lib/perf";
import { DashboardLayout } from "~/components/dashboard/DashboardLayout";
import {
  IconBrain,
  IconClip,
  IconCommand,
  IconModule,
  IconPlug,
  IconShield,
  IconTimer,
} from "~/components/icons";
import { Button, Field, Panel, Select, Code, Alert, useToast } from "~/components/ui";
import { PanelSkeleton } from "~/components/dashboard/PanelSkeleton";
import s from "./addUser.module.css";
import { BotStatusPanel } from "./BotStatusPanel";
import { VariablesReference } from "~/features/commands/VariablesReference";

const ChatModulesPanel = lazy(() =>
  import("./ChatModulesPanel").then((m) => ({ default: m.ChatModulesPanel }))
);
const ChannelAiPromptPanel = lazy(() =>
  import("./ChannelAiPromptPanel").then((m) => ({ default: m.ChannelAiPromptPanel }))
);
const CustomCommandsPanel = lazy(() =>
  import("./CustomCommandsPanel").then((m) => ({ default: m.CustomCommandsPanel }))
);
const AutoMessagesPanel = lazy(() =>
  import("./AutoMessagesPanel").then((m) => ({ default: m.AutoMessagesPanel }))
);
const TimersPanel = lazy(() =>
  import("./TimersPanel").then((m) => ({ default: m.TimersPanel }))
);
const ClipsPanel = lazy(() =>
  import("./ClipsPanel").then((m) => ({ default: m.ClipsPanel }))
);
const ModerationPanel = lazy(() =>
  import("./ModerationPanel").then((m) => ({ default: m.ModerationPanel }))
);

function renderLazyPanel(panel: ReactNode) {
  return <Suspense fallback={<PanelSkeleton title="Загрузка…" rows={3} />}>{panel}</Suspense>;
}

type SectionId = "overview" | "modules" | "ai-prompt" | "commands" | "timers" | "clips" | "moderation";

const NAV = [
  { id: "overview" as const, label: "Обзор", icon: <IconPlug size={16} /> },
  { id: "modules" as const, label: "Модули", icon: <IconModule size={16} /> },
  { id: "moderation" as const, label: "Модерация", icon: <IconShield size={16} /> },
  { id: "ai-prompt" as const, label: "AI-промт", icon: <IconBrain size={16} /> },
  { id: "commands" as const, label: "Команды", icon: <IconCommand size={16} /> },
  { id: "timers" as const, label: "Таймеры", icon: <IconTimer size={16} /> },
  { id: "clips" as const, label: "Клипы", icon: <IconClip size={16} /> },
];

function pickErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: unknown }).data;
    if (data && typeof data === "object") {
      const d = data as {
        message?: string;
        error?: string;
        code?: string;
        reason?: string | null;
        eligibility?: ChannelEligibilityResponse;
      };
      if (d.code === "channel_banned") {
        return d.reason
          ? `Канал заблокирован: ${d.reason}`
          : d.message || "Канал заблокирован для использования бота";
      }
      if (d.code === "channel_not_eligible" && d.eligibility?.failureReasons?.length) {
        return d.eligibility.failureReasons.join(" ");
      }
    }
  }
  return pickApiErrorMessage(error);
}

function broadcasterTypeLabel(t: ChannelEligibilityResponse["broadcasterType"]): string {
  if (t === "partner") return "Partner";
  if (t === "affiliate") return "Affiliate";
  return "нет";
}

export default function AddUser() {
  const { user } = useAuth();
  const toast = useToast();
  const userId = user?.id ?? "";
  const [selectedChannelId, setSelectedChannelId] = useState("");
  const bootstrapChannelId = selectedChannelId || userId;

  useEffect(() => {
    perfMark("channels_page_start");
  }, []);

  const { data: bootstrap, isLoading: bootstrapLoading } =
    useGetDashboardBootstrapQuery(bootstrapChannelId, {
      skip: !userId || !bootstrapChannelId,
      refetchOnMountOrArgChange: true,
    });

  const managedChannels = bootstrap?.managedChannels ?? [];
  const channelsLoading = bootstrapLoading && !bootstrap;

  useEffect(() => {
    if (bootstrap?.managedChannels?.length) {
      perfMark("channels_page_ready");
      perfMeasure("channels_page_ready", "channels_page_start", "channels_page_ready");
    }
  }, [bootstrap?.managedChannels?.length]);

  const [addBot, addState] = useAddBotToChannelMutation();
  const [removeBot, removeState] = useRemoveBotFromChannelMutation();
  const [activeSection, setActiveSection] = useState<SectionId>("overview");
  const [activatedSections, setActivatedSections] = useState<Set<SectionId>>(
    () => new Set(["overview"])
  );

  const handleNavigate = useCallback((id: string) => {
    const sectionId = id as SectionId;
    setActiveSection(sectionId);
    setActivatedSections((prev) => {
      if (prev.has(sectionId)) return prev;
      const next = new Set(prev);
      next.add(sectionId);
      return next;
    });
  }, []);

  const selectedChannel = useMemo(
    () => managedChannels.find((ch) => ch.id === selectedChannelId),
    [managedChannels, selectedChannelId]
  );

  const canManageBotConnection = useMemo(() => {
    if (!selectedChannelId) return false;
    if (selectedChannelId === userId) return true;
    if (selectedChannel?.source === "self") return true;
    return selectedChannel?.moderatorRole === "lead_moderator";
  }, [userId, selectedChannelId, selectedChannel]);

  const channelId = selectedChannelId || userId;

  const {
    data: liveBotStatus,
    isLoading: liveStatusLoading,
    isFetching: liveStatusFetching,
    isError: liveStatusError,
    error: liveStatusErrorObj,
    refetch: refetchBotStatus,
  } = useGetBotChannelStatusQuery(channelId, {
    skip: !channelId,
  });

  const botStatus = liveBotStatus ?? bootstrap?.botStatus;
  const liveStatusPending = (liveStatusLoading || liveStatusFetching) && liveBotStatus == null;
  const liveStatusUnavailable = liveStatusError && liveBotStatus == null;

  const subscribed = Boolean(botStatus?.subscribed);

  const needsEligibilityCheck =
    canManageBotConnection && Boolean(selectedChannelId) && botStatus?.subscribed !== true;

  const bootstrapEligibility = needsEligibilityCheck ? bootstrap?.eligibility ?? undefined : undefined;
  const needEligibilityFetch =
    needsEligibilityCheck && Boolean(selectedChannelId) && bootstrapEligibility == null && !bootstrapLoading;

  const {
    data: fetchedEligibility,
    isLoading: eligibilityFetching,
    isError: eligibilityFetchError,
    error: eligibilityFetchErrorObj,
    refetch: refetchEligibility,
  } = useGetChannelEligibilityQuery(selectedChannelId, {
    skip: !needEligibilityFetch,
  });

  const eligibility: ChannelEligibilityResponse | undefined = needsEligibilityCheck
    ? bootstrapEligibility
      ? {
          ...bootstrapEligibility,
          success: true,
          eligible: Boolean(bootstrapEligibility.eligible),
        }
      : fetchedEligibility
    : undefined;

  const eligibilityLoading =
    needsEligibilityCheck &&
    ((bootstrapLoading && bootstrapEligibility == null) ||
      (needEligibilityFetch && eligibilityFetching && !fetchedEligibility));

  const eligibilityFailed =
    needsEligibilityCheck &&
    !eligibilityLoading &&
    (eligibilityFetchError || eligibility == null || typeof eligibility.eligible !== "boolean");

  const canConnectBot = !needsEligibilityCheck || eligibility?.eligible === true;

  useEffect(() => {
    if (managedChannels.length > 0) {
      setSelectedChannelId((prev) => {
        if (prev && managedChannels.some((ch) => ch.id === prev)) return prev;
        return managedChannels[0].id;
      });
      return;
    }
    setSelectedChannelId((prev) => (prev ? prev : userId));
  }, [managedChannels, userId]);

  const handleAdd = async () => {
    if (!selectedChannelId) return;
    removeState.reset();
    try {
      const result = await addBot({ channelId: selectedChannelId }).unwrap();
      if (result.success) {
        toast(result.message ?? "Бот подключён", "success");
      }
    } catch {
      /* RTK Query handled below */
    }
  };

  const handleRemove = async () => {
    if (!selectedChannelId) return;
    addState.reset();
    try {
      const result = await removeBot({ channelId: selectedChannelId }).unwrap();
      if (result.success) {
        toast(result.message ?? "Бот отключён", "success");
      }
    } catch {
      /* RTK Query handled below */
    }
  };

  const addErr =
    addState.isError && !addState.isSuccess ? pickErrorMessage(addState.error) : null;
  const removeErr =
    removeState.isError && !removeState.isSuccess ? pickErrorMessage(removeState.error) : null;

  // Show errors as persistent alerts, success is shown via toast
  useEffect(() => {
    if (addErr) toast(addErr, "error");
  }, [addErr, toast]);

  useEffect(() => {
    if (removeErr) toast(removeErr, "error");
  }, [removeErr, toast]);

  const channelSelect = (
    <Field label="Канал">
      <Select
        value={selectedChannelId}
        onChange={(e) => setSelectedChannelId(e.target.value)}
        disabled={channelsLoading || managedChannels.length === 0}
      >
        {managedChannels.length === 0 ? (
          <option value={userId}>
            {channelsLoading ? "Загрузка…" : `${user.display_name ?? user.login} (ваш)`}
          </option>
        ) : (
          managedChannels.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {ch.name || ch.login || ch.id}
              {ch.source === "self"
                ? " (ваш)"
                : ch.moderatorRole === "lead_moderator"
                  ? " (вед. мод.)"
                  : " (мод.)"}
            </option>
          ))
        )}
      </Select>
    </Field>
  );

  const connectionCard = (
    <Panel title="Подключение">
      {selectedChannel ? (
        <p className={s.hint}>
          Канал: <strong>{selectedChannel.name || selectedChannel.login || selectedChannel.id}</strong>{" "}
          (<Code>{selectedChannel.id}</Code>)
        </p>
      ) : (
        <p className={s.hint}>
          Канал: <Code>{selectedChannelId || userId}</Code>
        </p>
      )}

      {canManageBotConnection ? (
        <>
          {needsEligibilityCheck && (
            <>
              {eligibilityLoading ? (
                <Alert tone="info" title="Проверка канала…" />
              ) : eligibilityFailed || !eligibility ? (
                <Alert tone="danger" live title="Не удалось проверить канал">
                  {eligibilityFetchError
                    ? pickApiErrorMessage(eligibilityFetchErrorObj, "Повторите позже.")
                    : "Повторите позже."}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void refetchEligibility()}
                    style={{ display: "block", marginTop: "0.5rem" }}
                  >
                    Повторить
                  </Button>
                </Alert>
              ) : eligibility.eligible ? (
                <Alert tone="success" title="Канал подходит">
                  {eligibility.login ? `@${eligibility.login}` : eligibility.broadcasterId} ·{" "}
                  {broadcasterTypeLabel(eligibility.broadcasterType)}
                  {eligibility.followerTotal !== null ? ` · ${eligibility.followerTotal} фол.` : null}
                </Alert>
              ) : (
                <Alert tone="warning" title="Канал пока не подходит">
                  Нужен Affiliate, Partner или ≥ {eligibility.minFollowers} фол.
                  {eligibility.followerTotal !== null
                    ? ` Сейчас: ${eligibility.followerTotal}, ${broadcasterTypeLabel(eligibility.broadcasterType)}.`
                    : null}
                  {eligibility.failureReasons.length > 0 && (
                    <ul style={{ margin: "0.35rem 0 0", paddingLeft: "1.1rem" }}>
                      {eligibility.failureReasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  )}
                </Alert>
              )}
            </>
          )}

          <div className={s.actions}>
            {liveStatusPending ? (
              <p className={s.hint}>Проверка статуса…</p>
            ) : liveStatusUnavailable ? (
              <Alert tone="danger" live title="Статус недоступен">
                {pickApiErrorMessage(liveStatusErrorObj, "Не удалось загрузить статус бота")}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void refetchBotStatus()}
                  style={{ display: "block", marginTop: "0.5rem" }}
                >
                  Повторить
                </Button>
              </Alert>
            ) : (
              botStatus?.subscribed ? (
                <Button
                  variant="danger"
                  size="md"
                  loading={removeState.isLoading}
                  disabled={addState.isLoading || !selectedChannelId}
                  onClick={() => void handleRemove()}
                >
                  Отключить бота
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  loading={addState.isLoading}
                  disabled={
                    removeState.isLoading ||
                    !selectedChannelId ||
                    !canConnectBot
                  }
                  onClick={() => void handleAdd()}
                >
                  Подключить бота
                </Button>
              )
            )}
          </div>
        </>
      ) : (
        <p className={s.hint}>
          Подключать бота может только владелец канала. Модераторы могут просматривать настройки.
        </p>
      )}
    </Panel>
  );

  const renderSection = () => {
    const isActivated = activatedSections.has(activeSection);

    switch (activeSection) {
      case "overview":
        return (
          <div className={s.sectionStack}>
            <BotStatusPanel channelId={channelId} pollActive={activeSection === "overview"} />
            {connectionCard}
          </div>
        );
      case "modules":
        return isActivated
          ? renderLazyPanel(<ChatModulesPanel channelId={channelId} subscribed={subscribed} />)
          : null;
      case "ai-prompt":
        return isActivated
          ? renderLazyPanel(<ChannelAiPromptPanel channelId={channelId} subscribed={subscribed} />)
          : null;
      case "commands":
        return isActivated
          ? renderLazyPanel(
              <>
                <VariablesReference />
                <CustomCommandsPanel channelId={channelId} subscribed={subscribed} />
                <AutoMessagesPanel channelId={channelId} subscribed={subscribed} />
              </>
            )
          : null;
      case "timers":
        return isActivated
          ? renderLazyPanel(<TimersPanel channelId={channelId} subscribed={subscribed} />)
          : null;
      case "clips":
        return isActivated
          ? renderLazyPanel(<ClipsPanel channelId={channelId} subscribed={subscribed} />)
          : null;
      case "moderation":
        return isActivated
          ? renderLazyPanel(<ModerationPanel channelId={channelId} subscribed={subscribed} />)
          : null;
    }
  };

  if (!userId || !user.login) {
    return null;
  }

  return (
    <DashboardLayout
      title="Панель бота"
      subtitle={`@${user.login}`}
      nav={NAV}
      activeId={activeSection}
      onNavigate={handleNavigate}
      sidebarExtra={channelSelect}
    >
      {renderSection()}
    </DashboardLayout>
  );
}