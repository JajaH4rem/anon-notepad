import type { Note } from "@/types";

export default function TabBar({
  openTabs,
  notes,
  selectedNoteId,
  onSelectedAction,
}: {
  openTabs: Note[];
  notes: Note[];
  selectedNoteId?: string | null;
  onSelectedAction: (note: Note) => void;
}) {
  return (
    <div className="h-10 border-b border-border bg-surface flex items-center">
      {/* app label — same width as sidebar */}
      <div className="w-48 shrink-0 h-full flex items-center px-4 border-r border-border text-xs text-muted">
        anon-notepad
      </div>

      {openTabs.map((tab) => {
        // read the note from notes so a rename shows up here too. the stored
        // tab keeps whatever title it had when it was opened
        const note = notes.find((note) => note.id === tab.id);
        if (!note) return null;

        return (
          <div
            key={note.id}
            onClick={() => onSelectedAction(note)}
            className={`h-full max-w-40 flex items-center px-4 border-r border-border text-xs cursor-pointer ${
              note.id === selectedNoteId
                ? "bg-background text-foreground"
                : "text-muted hover:bg-background"
            }`}
          >
            <span className="truncate">{note.title || "Untitled"}</span>
          </div>
        );
      })}
    </div>
  );
}
