import { useEffect, useState } from "react";
import type { Note } from "@/types";

export default function Editor({
  selectedNote,
  onNoteSavedAction,
}: {
  selectedNote: Note | null;
  onNoteSavedAction: () => void;
}) {
  // title and content states
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  // what the server has. selectedNote goes stale after a save, so we keep
  // our own copy and compare against this instead
  const [savedTitle, setSavedTitle] = useState("");
  const [savedContent, setSavedContent] = useState("");

  {
    /* Sync NotesContainer states with our local states */
  }
  useEffect(() => {
    function syncNote() {
      if (selectedNote) {
        setTitle(selectedNote.title);
        setContent(selectedNote.content);
        setSavedTitle(selectedNote.title);
        setSavedContent(selectedNote.content);
      }
    }
    syncNote();
    // only re-sync when a different note is opened. selectedNote gets a new
    // object identity on every refetch, which would wipe what is being typed
  }, [selectedNote?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  {
    /* debounced auto save, 1 sec timer. calls the notes PATCH endpoint */
  }
  useEffect(() => {
    if (!selectedNote) return;
    // compare against the last saved values, not selectedNote
    if (title === savedTitle && content === savedContent) return;

    // after 1 sec send the PATCH, with title, and content as payload
    // id is sent as path parameter
    const timer = setTimeout(async () => {
      const response = await fetch(`/api/notes/${selectedNote.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title, content: content }),
      });

      // leave the saved values alone when the save failed, so the next
      // keystroke tries again instead of pretending it worked
      if (!response.ok) return;

      // remember what we sent, not what is on screen now. the user may have
      // typed more while the request was in flight
      setSavedTitle(title);
      setSavedContent(content);
      onNoteSavedAction();
    }, 1000);
    return () => clearTimeout(timer);
  }, [
    title,
    content,
    onNoteSavedAction,
    selectedNote,
    savedTitle,
    savedContent,
  ]);

  return (
    <div className="flex-1 flex flex-col bg-background overflow-hidden">
      {selectedNote ? (
        <div className="flex flex-col flex-1">
          {/* title dynamic input, default title as value */}
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="w-full px-6 pt-6 pb-2 text-lg font-medium text-heading bg-transparent outline-none border-none placeholder:text-subtle"
            placeholder="Untitled"
          />
          {/* content dynamic typing, default content as value */}
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            className="flex-1 w-full px-6 py-2 text-sm text-foreground bg-transparent outline-none border-none resize-none placeholder:text-subtle"
            placeholder="Start writing..."
          />
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-sm text-subtle">
            Select a note or create a new one
          </p>
        </div>
      )}
    </div>
  );
}
