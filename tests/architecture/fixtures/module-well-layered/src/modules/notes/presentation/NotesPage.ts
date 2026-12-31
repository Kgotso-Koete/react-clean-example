import { Footer } from '../../../base/components/Footer';
import { request } from '../../../shared/request';
import { NoteTitle } from '../domain/NoteTitle';
import { createNote } from '../use-cases/createNote';

export const NotesPage = `${Footer}${request}${NoteTitle}${createNote}`;
