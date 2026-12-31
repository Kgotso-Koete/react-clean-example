// Made up for tests/architecture/boundaries.test.ts: the one forbidden import
// (only src/main/modules.ts, the registry, imports a module's main/).
import { notes } from '../modules/notes/main/index';

export const app = notes;
