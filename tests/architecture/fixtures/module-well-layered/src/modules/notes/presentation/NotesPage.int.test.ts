// An integration test (FI) puts the screen together with its real adapter, as
// the module's main/ does, so the layer rules leave test files out.
import { notesApi } from '../infra/notesApi';
import { NotesPage } from './NotesPage';

export const wired = `${NotesPage}${notesApi}`;
