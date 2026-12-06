import { useState } from "react";
import { Button, Code } from "~/components/ui";
import {
  COMMAND_VARIABLE_GROUPS,
  type CommandVariableGroup,
  type CommandVariableItem,
} from "~/features/commands/commandVariables";
import s from "./VariablesReference.module.css";

export function VariablesReference() {
  const [open, setOpen] = useState(false);

  return (
    <div className={s.block}>
      <Button variant="ghost" size="sm" onClick={() => setOpen((v) => !v)}>
        {open ? "Скрыть справочник переменных" : "Справочник переменных — что подставится в текст"}
      </Button>
      {open && (
        <div className={s.details}>
          <p className={s.desc}>
            Переменные пишутся в ответе команды или в авто-сообщении как <Code>$(имя)</Code>.
            В авто-сообщениях поля вроде <Code>$(user)</Code> и <Code>$(query)</Code>{" "}
            пустые — нет того, кто вызвал команду. Список зрителей для <Code>$(randomuser)</Code>{" "}
            собирается за текущий эфир и сбрасывается после окончания стрима.
          </p>
          {COMMAND_VARIABLE_GROUPS.map((group: CommandVariableGroup) => (
            <div key={group.title} className={s.group}>
              <p className={s.groupTitle}>{group.title}</p>
              <ul className={s.list}>
                {group.items.map((item: CommandVariableItem) => (
                  <li key={item.code} className={s.item}>
                    <p className={s.itemHead}>
                      <Code>{item.code}</Code>
                      <span className={s.itemLabel}>{item.label}</span>
                    </p>
                    <p className={s.itemDesc}>{item.description}</p>
                    {item.example ? (
                      <p className={s.itemExample}>
                        Пример: <span>{item.example}</span>
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}