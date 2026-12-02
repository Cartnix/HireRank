import { MainButton } from "@/shared/ui/buttons/MainButton";

export function NoteComposer({
  value,
  onChange,
  onSubmit,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
}) {
  return (
    <div className="flex gap-2">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Добавить заметку..."
        aria-label="Текст заметки"
        className="h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15"
        onKeyDown={(e) => e.key === "Enter" && onSubmit()}
      />
      <MainButton title="Добавить" onClick={onSubmit} className="h-10 shrink-0 rounded-md" />
    </div>
  );
}
