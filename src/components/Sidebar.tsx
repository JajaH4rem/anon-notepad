"use client";

import { useEffect, useState } from "react";
import type { Note } from "@/types";
import FolderIcon from "./icons/FolderIcon";

// sidebar accepts notes object with 3 string fields
// id, title, and content
export default function Sidebar({
  notes,
  hasError,
  selectedNoteId,
  onSelectedAction,
  onNoteDeletedAction,
  onNoteRenamedAction,
  onErrorAction,
}: {
  notes: Note[];
  hasError: boolean;
  selectedNoteId?: string | null;
  onSelectedAction: (note: Note) => void;
  onNoteDeletedAction: (deletedId: string) => void;
  onNoteRenamedAction: (renamedId: string, renamedTitle: string) => void;
  onErrorAction: (message: string) => void;
}) {
  const [renameValue, setRenameValue] = useState<string>("");
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [modal, setModal] = useState<{
    type: "rename" | "delete";
    noteId: string;
  } | null>(null);

  useEffect(() => {
    function getId() {
      setUserId(localStorage.getItem("anonymousUserId"));
    }
    getId();
  }, []);

  useEffect(() => {
    if (!modal) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setModal(null);
        setOpenNoteId(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modal]);

  // returns false when the server refused, so onConfirm can leave the note alone
  async function onDelete(id: string) {
    try {
      const response = await fetch(`/api/notes/${id}`, {
        method: "DELETE",
      });
      setOpenNoteId(null);
      return response.ok;
    } catch {
      // fetch only throws when the request never reached the server
      setOpenNoteId(null);
      return false;
    }
  }

  // rename only changes the title. sending content here would overwrite
  // whatever is being typed in the Editor with an older copy
  async function onRename(id: string) {
    try {
      const response = await fetch(`/api/notes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: renameValue,
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }
  async function onConfirm() {
    if (!modal) return;
    if (modal.type === "delete") {
      const deleted = await onDelete(modal.noteId);
      if (!deleted) {
        setModal(null);
        onErrorAction("Could not delete the note. Try again.");
        return;
      }
      onNoteDeletedAction(modal.noteId);
    }
    if (modal.type === "rename") {
      // a title of only spaces renders as nothing, so treat it as no title
      if (!renameValue.trim()) return;
      const renamed = await onRename(modal.noteId);
      if (!renamed) {
        setModal(null);
        onErrorAction("Could not rename the note. Try again.");
        return;
      }
      onNoteRenamedAction(modal.noteId, renameValue);
    }
    setOpenNoteId(null);
    setModal(null);
  }
  return (
    <div className="w-48 border-r border-border bg-surface flex flex-col">
      <div className="h-10 px-4 flex items-center gap-2 text-sm border-border">
        {/* render folder icon beside: user/anon-notes */}
        <FolderIcon />
        {userId ? `${userId.slice(0, 6)} / anon-notes` : "anon-notes"}
      </div>
      {openNoteId && (
        <div
          className="fixed inset-0 z-10"
          onClick={() => setOpenNoteId(null)}
        />
      )}
      <div className="ml-3 border-l border-subtle">
        {notes.length === 0 && !hasError && (
          <p className="px-2 py-1 text-sm text-subtle">No notes yet</p>
        )}
        {notes.map((note) => (
          <div
            key={note.id}
            className={`flex items-center justify-between relative px-2 py-1 group ${
              note.id === selectedNoteId
                ? "bg-background"
                : "hover:bg-background"
            }`}
          >
            <div
              onClick={() => onSelectedAction(note)}
              className="flex-1 truncate text-sm text-foreground cursor-pointer"
            >
              {note.title}
            </div>
            <button
              onClick={() => setOpenNoteId(note.id)}
              className="text-muted hover:text-foreground opacity-0 group-hover:opacity-100 px-1 text-xs"
            >
              •••
            </button>
            {openNoteId === note.id && (
              <div className="absolute top-full right-0 z-10 border border-border bg-surface shadow-sm min-w-24">
                <button
                  onClick={() => {
                    setOpenNoteId(null);
                    setModal({ type: "delete", noteId: note.id });
                  }}
                  className="w-full text-left px-3 py-1.5 text-sm text-foreground hover:bg-background"
                >
                  Delete
                </button>
                <button
                  onClick={() => {
                    setOpenNoteId(null);
                    // start from the current name, not the last renamed one
                    setRenameValue(note.title);
                    setModal({ type: "rename", noteId: note.id });
                  }}
                  className="w-full text-left px-3 py-1.5 text-sm text-foreground hover:bg-background"
                >
                  Rename
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {modal && (
        <div className="fixed inset-0 flex items-center justify-center z-10">
          <div
            className="fixed inset-0 bg-black opacity-50"
            onClick={() => setModal(null)}
          />
          <div className="relative z-20 bg-surface border border-border p-4 w-64 shadow-md">
            <p className="text-sm text-heading font-medium mb-3">
              {modal.type === "delete" ? "Delete this note?" : "Rename note"}
            </p>

            {modal.type === "rename" && (
              <input
                autoFocus
                value={renameValue}
                placeholder="New Name"
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") onConfirm();
                }}
                className="w-full border border-border bg-background text-foreground text-sm px-2 py-1 mb-3 outline-none focus:border-muted"
              />
            )}

            {modal.type === "delete" && (
              <p className="text-xs text-muted mb-3">This cannot be undone.</p>
            )}

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setModal(null);
                  setOpenNoteId(null);
                }}
                className="px-3 py-1 text-sm text-muted hover:text-foreground border border-border"
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                className="px-3 py-1 text-sm text-heading hover:text-foreground border border-border"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
