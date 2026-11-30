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

  // set when a save is rejected, so the status line can say so
  const [saveFailed, setSaveFailed] = useState(false);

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
        setSaveFailed(false);
      }
    }
    syncNote();
    // only re-sync when a different note is opened. selectedNote gets a new
    // object identity on every refetch, which would wipe what is being typed
  }, [selectedNote?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  {
    /* a rename happens outside the Editor, so take the new title but leave
       the content alone, it may be mid-edit */
  }
  useEffect(() => {
    function syncTitle() {
      if (!selectedNote) return;
      setTitle(selectedNote.title);
      setSavedTitle(selectedNote.title);
    }
    syncTitle();
  }, [selectedNote?.title]); // eslint-disable-line react-hooks/exhaustive-deps

  // true when what is on screen differs from what the server has
  const isUnsaved = title !== savedTitle || content !== savedContent;

  // what the status line shows. a failed save only matters while there is
  // still something unsaved, otherwise the note did save in the end
  let saveStatus = "Saved";
  if (isUnsaved && saveFailed && !title.trim()) {
    saveStatus = "Title is required";
  } else if (isUnsaved && saveFailed) {
    saveStatus = "Could not save";
  } else if (isUnsaved) {
    saveStatus = "Unsaved changes";
  }

  // used by the timer, the Save button, ctrl+s, and on blur
  async function saveNote() {
    if (!selectedNote) return;
    if (!isUnsaved) return;
    // the route rejects a blank title with a 400, so stop here instead
    if (!title.trim()) {
      setSaveFailed(true);
      return;
    }

    const response = await fetch(`/api/notes/${selectedNote.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title, content: content }),
    });

    // leave the saved values alone when the save failed, so the next
    // keystroke tries again instead of pretending it worked
    if (!response.ok) {
      setSaveFailed(true);
      return;
    }

    // remember what we sent, not what is on screen now. the user may have
    // typed more while the request was in flight
    setSaveFailed(false);
    setSavedTitle(title);
    setSavedContent(content);
    onNoteSavedAction();
  }

  {
    /* debounced auto save, 1 sec timer. calls the notes PATCH endpoint */
  }
  useEffect(() => {
    if (!selectedNote) return;
    // compare against the last saved values, not selectedNote
    if (title === savedTitle && content === savedContent) return;

    const timer = setTimeout(() => {
      saveNote();
    }, 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, content, savedTitle, savedContent, selectedNote?.id]);

  // warn before closing the browser with unsaved changes
  useEffect(() => {
    if (!isUnsaved) return;
    function warnOnClose(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", warnOnClose);
    return () => window.removeEventListener("beforeunload", warnOnClose);
  }, [isUnsaved]);

  return (
    <div className="flex-1 flex flex-col bg-background overflow-hidden">
      {selectedNote ? (
        <div
          className="flex flex-col flex-1"
          onKeyDown={(event) => {
            // ctrl+s saves instead of opening the browser save dialog
            if (
              (event.ctrlKey || event.metaKey) &&
              event.key.toLowerCase() === "s"
            ) {
              event.preventDefault();
              saveNote();
            }
          }}
        >
          {/* save status and Save button */}
          <div className="h-8 px-6 flex items-center justify-end gap-3">
            <span className="text-xs text-muted">{saveStatus}</span>
            <button
              onClick={() => saveNote()}
              disabled={!isUnsaved}
              className="text-xs text-muted hover:text-foreground disabled:text-subtle disabled:hover:text-subtle px-2 py-0.5 border border-border"
            >
              Save
            </button>
          </div>
          {/* title dynamic input, default title as value */}
          <input
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              // a new edit clears the old failure, the timer will try again
              setSaveFailed(false);
            }}
            onBlur={() => saveNote()}
            className="w-full px-6 pt-2 pb-2 text-lg font-medium text-heading bg-transparent outline-none border-none placeholder:text-subtle"
            placeholder="Untitled"
          />
          {/* content dynamic typing, default content as value */}
          {/* key gives each note its own textarea, so undo never crosses notes */}
          <textarea
            key={selectedNote.id}
            value={content}
            onChange={(event) => {
              setContent(event.target.value);
              // a new edit clears the old failure, the timer will try again
              setSaveFailed(false);
            }}
            onBlur={() => saveNote()}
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
