"use client";

import Editor from "@/components/Editor";
import Sidebar from "@/components/Sidebar";
import Toolbar from "@/components/Toolbar";
import TabBar from "@/components/TabBar";

import type { Note } from "@/types";

import { useEffect, useState } from "react";

export default function NotesContainer() {
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [openTabs, setOpenTabs] = useState<Note[]>([]);
  const [hasLoadedTabs, setHasLoadedTabs] = useState(false);

  // shown in a strip under the toolbar when something goes wrong
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // load tabs from localStorage on page load or mount
  // use inner function to avoid react-hooks/set-state-in-effect ESLint warning
  useEffect(() => {
    function getLocalTabs() {
      try {
        const userId = localStorage.getItem("anonymousUserId");
        if (!userId) return;
        const saved = localStorage.getItem(`openTabs:${userId}`);
        if (!saved) return;
        const parsed: Note[] = JSON.parse(saved);
        setOpenTabs(parsed);
      } catch {
        // do nothing
      } finally {
        setHasLoadedTabs(true);
      }
    }
    getLocalTabs();
  }, []);

  // invokable function to fetch notes
  async function fetchNotes() {
    const userId = localStorage.getItem("anonymousUserId");
    if (!userId) return;

    try {
      const response = await fetch(`/api/notes?userId=${userId}`);
      // keep the old list instead of overwriting it with an error
      if (!response.ok) {
        setErrorMessage("Could not load your notes. Try refreshing the page.");
        return;
      }
      const data = await response.json();
      // the route returns an error object on failure, so make sure this is a list
      if (!Array.isArray(data)) {
        setErrorMessage("Could not load your notes. Try refreshing the page.");
        return;
      }
      setErrorMessage(null);
      setNotes(data);
    } catch {
      // fetch only throws when the request never reached the server
      setErrorMessage("Could not reach the server. Check your connection.");
    }
  }

  // helper for adding openTabs
  function openTab(note: Note) {
    setOpenTabs((previous) => {
      if (previous.find((tab) => tab.id === note.id)) return previous;
      return [...previous, note];
    });
  }

  // closing a tab only hides the note, it does not delete it
  function closeTab(closedId: string) {
    const closedIndex = openTabs.findIndex((tab) => tab.id === closedId);
    const remaining = openTabs.filter((tab) => tab.id !== closedId);
    setOpenTabs(remaining);

    // only move the editor when the tab being closed is the open one
    if (selectedNote?.id !== closedId) return;

    if (remaining.length === 0) {
      setSelectedNote(null);
      return;
    }

    // take the tab on the left, or the first one when closing the leftmost
    const neighbour = remaining[closedIndex - 1] ?? remaining[0];
    const freshNote = notes.find((note) => note.id === neighbour.id);
    setSelectedNote(freshNote ?? null);
  }

  // save openTabs to localStorage whenever it changes
  useEffect(() => {
    if (!hasLoadedTabs) return; //no overwrite, initial load only
    const userId = localStorage.getItem("anonymousUserId");
    if (!userId) return;
    localStorage.setItem(`openTabs:${userId}`, JSON.stringify(openTabs));
  }, [openTabs, hasLoadedTabs]);

  // initial render fetch via invoking fetchNotes
  useEffect(() => {
    function loadNotes() {
      fetchNotes();
    }
    loadNotes();
  }, []);

  return (
    <div className="flex flex-col h-screen">
      <TabBar
        openTabs={openTabs}
        notes={notes}
        selectedNoteId={selectedNote?.id}
        onSelectedAction={(note: Note) => {
          setSelectedNote(note);
        }}
        onTabClosedAction={closeTab}
      />
      {/* Container for Sidebar, Toolbar, and Editor. Takes space side-by-side */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar -- takes left side of container */}
        <Sidebar
          notes={notes}
          hasError={errorMessage !== null}
          onSelectedAction={(note: Note) => {
            setSelectedNote(note);
            openTab(note);
          }}
          selectedNoteId={selectedNote?.id}
          onNoteDeletedAction={(deletedId: string) => {
            fetchNotes();
            // drop the tab too, the note it points to is gone
            setOpenTabs((previous) =>
              previous.filter((tab) => tab.id !== deletedId)
            );
            if (selectedNote?.id === deletedId) setSelectedNote(null);
          }}
          onNoteRenamedAction={(renamedId: string, newTitle: string) => {
            // the Editor only re-syncs when the note id changes, so giving it a
            // new object with the same id does not disturb what is being typed
            if (renamedId === selectedNote?.id) {
              setSelectedNote({ ...selectedNote, title: newTitle });
            }
            fetchNotes();
          }}
          onErrorAction={(message: string) => {
            setErrorMessage(message);
          }}
        />

        {/* Inner container for Toolbar and Editor -- right side -- stacks vertically */}
        <div className="flex flex-col flex-1">
          {/* Toolbar -- takes top portion */}
          <Toolbar
            onNoteCreatedAction={(note: Note) => {
              fetchNotes();
              setSelectedNote(note);
              openTab(note);
            }}
            onErrorAction={(message: string) => {
              setErrorMessage(message);
            }}
          />

          {/* error strip -- sits between the toolbar and the editor */}
          {errorMessage && (
            <div className="px-4 py-2 border-b border-border bg-surface flex items-center justify-between gap-4">
              <span className="text-xs text-foreground">{errorMessage}</span>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-xs text-muted hover:text-foreground px-1"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Editor -- takes bottom portion */}
          <Editor selectedNote={selectedNote} onNoteSavedAction={fetchNotes} />
        </div>
      </div>
    </div>
  );
}
