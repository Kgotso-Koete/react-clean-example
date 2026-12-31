// Made up for tests/architecture/boundaries.test.ts: upstream's start-up file
// may import src/main/, since it sits with it at the top (plan 3, Decision 4).
import { layout } from '../main/layout';

export const app = layout;
