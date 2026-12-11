import { Note } from '../note';

// In-memory store for the demo: lost on restart, not shared between instances.
let nextId = 0;
export const notes: Note[] = [];

export function addNote(note: string): void {
  notes.push({ id: nextId++, note, createdAt: new Date().toISOString() });
}

export function removeNote(id: number): void {
  const index = notes.findIndex((note) => note.id === id);
  if (index !== -1) notes.splice(index, 1);
}
