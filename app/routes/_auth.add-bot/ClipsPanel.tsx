import { useEffect, useState } from "react";
import {
  type CustomCommandUserLevel,
  useGetClipsSettingsQuery,
  usePatchClipsSettingsMutation,
} from "~/api";
import { PanelSkeleton } from "~/components/dashboard/PanelSkeleton";
import {
  Button,
  Panel,
  Field,
  Input,
  Select,
  Code,
  Alert,
  useToast,
} from "~/components/ui";
import s from "./ClipsPanel.module.css";

type Props = {
  channelId: string;
  subscribed: boolean;
};

const USER_LEVEL_OPTIONS: { value: CustomCommandUserLevel; label: string }[] = [
  { value: "everyone", label: "Любой зритель" },
  { value: "vip", label: "VIP и выше" },
  { value: "mod", label: "Модераторы и выше" },
  { value: "broadcaster", label: "Только стример" },
];

const PATCH_ERROR_LABELS: Record<string, string> = {
  invalid_user_level: "Некорректный уровень доступа.",
  invalid_cooldown: "Кулдаун должен быть от 0 до 300 секунд.",
  nothing_to_update: "Нечего обновлять.",
};

function pickFetchError(error: unknown): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: unknown }).data;
    if (data && typeof data === "object") {
      const d = data as { message?: string; error?: string };
      if (typeof d.error === "string" && PATCH_ERROR_LABELS[d.error]) {
        return PATCH_ERROR_LABELS[d.error];
      }
      if (d.message) return String(d.message);
      if (d.error) return String(d.error);
    }
  }
  return "Ошибка запроса";
}

export function ClipsPanel({ channelId, subscribed }: Props) {
  const toast = useToast();
  const { data, error, isLoading, isFetching } = useGetClipsSettingsQuery(channelId, {
    skip: !channelId || !subscribed,
  });
  const [patchSettings, patchState] = usePatchClipsSettingsMutation();

  const [invokeLevel, setInvokeLevel] = useState<CustomCommandUserLevel>("everyone");
  const [cooldown, setCooldown] = useState("30");

  useEffect(() => {
    if (data?.invokeUserLevel) setInvokeLevel(data.invokeUserLevel);
    if (typeof data?.cooldownSeconds === "number") setCooldown(String(data.cooldownSeconds));
  }, [data?.invokeUserLevel, data?.cooldownSeconds]);

  if (!subscribed) {
    return null;
  }

  if (isLoading && !data) {
    return <PanelSkeleton title="Клипы (!clip)" rows={3} />;
  }

  const busy = patchState.isLoading || (isFetching && !data);

  async function handleInvokeLevelChange(level: CustomCommandUserLevel) {
    setInvokeLevel(level);
    try {
      await patchSettings({ channelId, userLevel: level }).unwrap();
    } catch (e) {
      toast(pickFetchError(e), "error");
    }
  }

  async function handleCooldownBlur() {
    const parsed = Number.parseInt(cooldown, 10);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 300) {
      toast("Кулдаун: целое число от 0 до 300 секунд.", "error");
      return;
    }
    if (data && parsed === data.cooldownSeconds) return;
    try {
      await patchSettings({ channelId, cooldownSeconds: parsed }).unwrap();
    } catch (e) {
      toast(pickFetchError(e), "error");
    }
  }

  return (
    <Panel
      title="Клипы (!clip)"
      description={
        <>
          В чате: <Code>!clip</Code> — 30 сек. с ником; <Code>!clip 45</Code> — 45 сек.;{" "}
          <Code>!clip название</Code> — своё название; <Code>!clip название 45</Code> — название и длительность.
          Модуль выключается в «Модулях чата».
        </>
      }
    >
      {isLoading && <Alert tone="info" title="Загрузка настроек…" />}
      {error && <Alert tone="danger" live title="Не удалось загрузить настройки клипов." />}

      <div className={s.grid}>
        <Field label="Кто может вызывать !clip">
          <Select
            value={invokeLevel}
            disabled={busy || isLoading}
            onChange={(e) => void handleInvokeLevelChange(e.target.value as CustomCommandUserLevel)}
          >
            {USER_LEVEL_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </Select>
        </Field>

        <Field label="Кулдаун на зрителя (сек., 0–300)">
          <Input
            type="number"
            min={0}
            max={300}
            value={cooldown}
            disabled={busy || isLoading}
            onChange={(e) => setCooldown(e.target.value)}
            onBlur={() => void handleCooldownBlur()}
          />
        </Field>
      </div>
    </Panel>
  );
}