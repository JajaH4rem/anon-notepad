"use client";
import { useState } from "react";
import type { Note } from "@/types";

export default function Toolbar({
  onNoteCreatedAction,
  onErrorAction,
}: {
  onNoteCreatedAction: (note: Note) => void;
  onErrorAction: (message: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="h-10 border-b border-border bg-surface flex items-center px-2 relative">
      {/* flip isOpen state on and off */}
      {/* used as condition for conditional render */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="text-sm text-muted hover:text-foreground px-2 py-1"
      >
        File
      </button>
      {isOpen && (
        <div className="fixed inset-0" onClick={() => setIsOpen(false)} />
      )}
      {/* Conditional render for File button dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 border border-border bg-surface shadow-sm z-10 min-w-32">
          <button
            className="w-full text-left px-3 py-1.5 text-sm text-foreground hover:bg-background"
            onClick={() => {
              // fetch userId and POST new note with defaults
              const userId = localStorage.getItem("anonymousUserId");

              if (!userId) {
                setIsOpen(false);
                onErrorAction("Still setting up. Try again in a moment.");
                return;
              }

              // IIFE for notes POST
              (async () => {
                try {
                  const response = await fetch("/api/notes", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      title: "Untitled",
                      content: "",
                      userId: userId,
                    }),
                  });
                  setIsOpen(false);
                  // don't pass an error object up as if it were a note
                  if (!response.ok) {
                    onErrorAction("Could not create the note. Try again.");
                    return;
                  }
                  const note = (await response.json()) as Note;
                  onNoteCreatedAction(note);
                } catch {
                  // fetch only throws when the request never reached the server
                  setIsOpen(false);
                  onErrorAction(
                    "Could not reach the server. Check your connection."
                  );
                }
              })();
            }}
          >
            New Note
          </button>
        </div>
      )}
    </div>
  );
}
