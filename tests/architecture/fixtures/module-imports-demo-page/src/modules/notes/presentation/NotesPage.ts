// Made up for tests/architecture/boundaries.test.ts: upstream's components
// are allowed; the demo page is the one forbidden import.
import { Footer } from '../../../base/components/Footer';
import { Welcome } from '../../../base/pages/Welcome';

export const NotesPage = `${Footer}${Welcome}`;
