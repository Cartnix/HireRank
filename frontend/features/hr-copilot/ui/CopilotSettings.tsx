"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useDemo, DEMO_TENANT } from "@/features/demo/DemoProvider";
import { apiFetch } from "@/shared/api/client";
import { PromptSchema, type Action } from "../model/types";
import { SectionTitle } from "@/shared/ui/SectionTitle";
import { actionLabel, card, inputClass, primary, secondary } from "./constants";

type Settings = Omit<ReturnType<typeof PromptSchema.parse>, "tenantId">;

export function CopilotSettings() {
  const demo = useDemo();
  const [live, setLive] = useState<Settings | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [fileError, setFileError] = useState("");
  const allowed = ["hr", "administrator", "superuser"].includes(demo.role);

  useEffect(() => {
    if (demo.enabled || !allowed) return;
    let active = true;
    void apiFetch<Settings>("/copilot/settings", { cache: "no-store" })
      .then((value) => {
        if (active) setLive(value);
      })
      .catch((error) => {
        if (active) setMessage(error.message);
      });
    return () => {
      active = false;
    };
  }, [demo.enabled, allowed]);

  const prompt = demo.enabled
    ? demo.state.prompts.find((item) => item.tenantId === DEMO_TENANT)
    : live;

  if (!allowed) {
    return <p role="alert">Инструкции доступны HR и администратору.</p>;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!prompt || busy) return;
    const data = new FormData(event.currentTarget);
    try {
      const lines = (key: string) =>
        String(data.get(key) ?? "")
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
      const parsed = PromptSchema.parse({
        ...prompt,
        tenantId: DEMO_TENANT,
        text: String(data.get("prompt") ?? "").trim(),
        greenFlags: lines("greenFlags"),
        redFlags: lines("redFlags"),
        allowedActions: data.getAll("action"),
        useMemory: data.get("memory") === "on",
        memoryMarkdown: String(data.get("memoryMarkdown") ?? ""),
      });

      if (demo.enabled) {
        if (
          demo.update((next) => {
            const index = next.prompts.findIndex(
              (item) => item.tenantId === DEMO_TENANT,
            );
            next.prompts[index] = {
              ...parsed,
              version: parsed.version + 1,
            };
            next.audit.unshift({
              id: crypto.randomUUID(),
              tenantId: DEMO_TENANT,
              candidateId: null,
              actor: demo.role,
              action: "prompt.updated",
              detail: `v${parsed.version + 1}`,
              createdAt: new Date().toISOString(),
            });
          })
        ) {
          setMessage("Настройки отправлены в тестовую БД.");
        }
      } else {
        setBusy(true);
        const body: Settings & { tenantId?: string } = { ...parsed };
        delete body.tenantId;
        setLive(
          await apiFetch<Settings>("/copilot/settings", {
            method: "PUT",
            json: body,
          }),
        );
        setMessage("Настройки сохранены в рабочей БД.");
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Не удалось сохранить настройки",
      );
    } finally {
      setBusy(false);
    }
  }

  const labelClass = "mb-1.5 block text-xs font-medium text-foreground-secondary";
  const sectionClass = "space-y-4 border-b border-border pb-6 last:border-b-0 last:pb-0";

  return (
    <div className="max-w-3xl space-y-8 pb-14">
      <SectionTitle
        title="Инструкции"
        subtitle="Как HR Copilot оценивает кандидатов"
        variant="plain"
      />
      <p className="m-0 max-w-2xl text-sm leading-6 text-muted-foreground">
        В рабочем режиме инструкция, green/red flags, память и разрешённые
        рекомендации применяются к следующей оценке кандидата. Рекомендации
        требуют подтверждения HR.
      </p>
      {(message || demo.message) && (
        <p role="status" className="m-0 border-l-2 border-brand-primary py-1 pl-3 text-sm text-foreground-secondary">
          {demo.message || message}
        </p>
      )}
      {!prompt ? (
        <div role="status" aria-busy="true" aria-label="Загрузка настроек" className={`${card} space-y-4`}>
          {[7, 4, 3].map((rows, i) => (
            <span key={i} className="block animate-pulse rounded-sm bg-muted" style={{ height: rows * 14 }} />
          ))}
        </div>
      ) : (
        <form
          key={`${demo.enabled}:${prompt.version}`}
          onSubmit={save}
          className={`${card} space-y-6`}
        >
          <fieldset
            disabled={busy || demo.pending || !demo.canMutate}
            className="m-0 min-w-0 space-y-6 border-0 p-0"
          >
            <div className={sectionClass}>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Инструкция Copilot</span>
                <textarea
                  required
                  minLength={12}
                  maxLength={20000}
                  name="prompt"
                  rows={7}
                  defaultValue={prompt.text}
                  className={`${inputClass} leading-6`}
                />
              </label>
            </div>

            <div className={`${sectionClass} grid gap-6 sm:grid-cols-2 sm:space-y-0`}>
              <label className="block">
                <span className={labelClass}>Green flags · по одному критерию на строку</span>
                <textarea
                  name="greenFlags"
                  rows={4}
                  defaultValue={prompt.greenFlags.join("\n")}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className={labelClass}>Red flags · по одному критерию на строку</span>
                <textarea
                  name="redFlags"
                  rows={4}
                  defaultValue={prompt.redFlags.join("\n")}
                  className={inputClass}
                />
              </label>
            </div>

            <fieldset className={`${sectionClass} m-0 min-w-0 border-x-0 border-t-0 px-0 pt-0`}>
              <legend className="mb-3 p-0 text-sm font-semibold">
                Разрешённые рекомендации
              </legend>
              <div className="flex flex-wrap gap-2">
                {Object.entries(actionLabel).map(([action, name]) => (
                  <label key={action} className={`${secondary} flex cursor-pointer items-center gap-2`}>
                    <input
                      type="checkbox"
                      name="action"
                      value={action}
                      defaultChecked={prompt.allowedActions.includes(
                        action as Action,
                      )}
                    />
                    {name}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className={sectionClass}>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="memory"
                  defaultChecked={prompt.useMemory}
                />
                Использовать память HR и memory.md
              </label>
              <label className="block">
                <span className={labelClass}>Опциональный memory.md</span>
                <input
                  type="file"
                  accept=".md,text/markdown,text/plain"
                  className={inputClass}
                  onChange={async (event) => {
                    const file = event.currentTarget.files?.[0];
                    const form = event.currentTarget.form;
                    if (!file || !form) return;
                    if (file.size > 100000) {
                      setFileError("Размер memory.md должен быть не больше 100 КБ");
                      return;
                    }
                    const content = await file.text();
                    const area = form.elements.namedItem("memoryMarkdown");
                    if (area instanceof HTMLTextAreaElement) area.value = content;
                    setFileError("");
                  }}
                />
              </label>
              {fileError && (
                <p role="alert" className="m-0 border-l-2 border-danger py-1 pl-3 text-sm text-danger">
                  {fileError}
                </p>
              )}
              <label className="block">
                <span className={labelClass}>Содержимое memory.md</span>
                <textarea
                  name="memoryMarkdown"
                  rows={5}
                  maxLength={100000}
                  defaultValue={prompt.memoryMarkdown}
                  className={inputClass}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="m-0 max-w-md text-xs leading-5 text-muted-foreground">
                Конфигурация хранится на сервере в текущей среде. Очистка браузера
                не удаляет сохранённые настройки.
              </p>
              <button className={primary}>
                {busy ? "Сохраняем…" : `Сохранить настройки · v${prompt.version}`}
              </button>
            </div>
          </fieldset>
        </form>
      )}
    </div>
  );
}
