# anon-notepad

An anonymous online notepad. Users can create, edit, save, and manage plain-text notes without registering an account. Notes are stored in PostgreSQL and associated with a browser-based anonymous identifier.

Built as a learning project to practice full-stack web development. Contributions from other learners are welcome. See CONTRIBUTING.md.

## Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Database:** PostgreSQL (Neon)
- **ORM:** Drizzle ORM
- **Hosting:** Vercel

## Architecture

See [docs/architecture.md](docs/architecture.md) for

- Component state ownership
- prop flow
- API calls
- Database schema

## Current Features

- Create, rename, and delete notes
- Plain-text editing, saved a second after you stop typing
- Save status and a Save action, with Ctrl+S
- Multiple notes open in tabs, with switching and closing
- Anonymous access without registration

## Planned

- Explicit save only, without the autosave
- Import and export plain-text files
- Undo and redo beyond what the browser already gives a textarea
- Per visitor note isolation, see below

## Notes and Limitations

This is a learning project. It is not hardened and should not be used for anything you would mind losing or anyone else reading.

- **Notes are not private yet.** A note is tied to an anonymous id kept in browser storage, and the API trusts that id as sent. Anyone who passes a different id can read, change, or delete that account's notes. Enforcing ownership on the server is the next piece of work.
- **Do not store sensitive information.** See the point above.
- **Clearing browser data loses access to your notes.** The notes stay in the database, but the id that points to them is gone.
- There is no rate limiting on any endpoint.
