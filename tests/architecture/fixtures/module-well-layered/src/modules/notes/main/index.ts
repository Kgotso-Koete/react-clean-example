import { notesApi } from '../infra/notesApi';
import { NotesPage } from '../presentation/NotesPage';
import { createNote } from '../use-cases/createNote';

export const notes = `${notesApi}${NotesPage}${createNote}`;
