import { request } from '../../../shared/request';
import { NoteTitle } from '../domain/NoteTitle';
import { createNote } from '../use-cases/createNote';

export const notesApi = `${request}${NoteTitle}${createNote}`;
