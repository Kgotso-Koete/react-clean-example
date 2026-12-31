// Unit tests (FU) for the registry (plan 3, Step 5; Decision 10): what the
// app gathers from the modules listed in src/main/modules.ts, and the checks
// that stop the start-up when the list is wrong. Made-up modules only; the
// real list is proved by the first module's end-to-end test (Step 7).
//
// Stories:
// - WMOD.D1.DV.J1.A2: one entry adds a module to the app: its pages, its menu
//   items, its translations and its fake API answers all come from it.
// - WMOD.D1.DV.J1.A3: a module left out contributes nothing, and a module
//   whose dependency is missing refuses to start, naming the missing module.
import { taggedIt } from '@root/tests/taggedIt';
import type { LocaleInfo } from '@shared/i18n/locale';
import type { ModuleDeclaration } from '@shared/module';
import { HttpResponse, http } from 'msw';
import { describe, expect } from 'vitest';
import { mergeMessages, register } from './registry';

// A made-up module: everything empty unless the test gives it.
function aModule(
  name: string,
  more: Partial<ModuleDeclaration> = {},
): ModuleDeclaration {
  return { name, needs: [], routes: [], messages: {}, fakeApi: [], ...more };
}

const notesPage = async () => ({ default: () => null });
const tasksPage = async () => ({ default: () => null });

describe('register: a wrong list, and a module left out of it', () => {
  const it = taggedIt('WMOD.D1.DV.J1.A3');

  it("stops the start-up, naming both, when a module needs one that isn't listed", () => {
    expect(() => register([aModule('notes', { needs: ['accounts'] })])).toThrow(
      "src/main/modules.ts: the module 'notes' needs 'accounts', which isn't listed",
    );
  });

  it('stops the start-up, naming it, when two modules have the same name', () => {
    expect(() => register([aModule('notes'), aModule('notes')])).toThrow(
      "src/main/modules.ts: two modules are named 'notes'",
    );
  });

  it('starts when every module it needs is listed, wherever in the list', () => {
    expect(() =>
      register([
        aModule('notes', { needs: ['accounts'] }),
        aModule('accounts'),
      ]),
    ).not.toThrow();
  });

  it('gathers nothing from a module left out of the list', () => {
    // tasks is written, but left out of the list.
    const notes = aModule('notes', {
      routes: [{ path: '/notes', name: 'notes', page: notesPage }],
    });
    const tasks = aModule('tasks', {
      routes: [{ path: '/tasks', name: 'tasks', page: tasksPage }],
      messages: { 'en-US': { 'menu.tasks': 'Tasks' } },
    });

    const app = register([notes]);

    expect(app.routes).toEqual(notes.routes);
    expect(app.routes).not.toContainEqual(tasks.routes[0]);
    expect(app.messages).toEqual({});
  });
});

describe('register: wiring a module in', () => {
  const it = taggedIt('WMOD.D1.DV.J1.A2');

  it("gathers every listed module's routes, translations and fake API answers, in the list's order", () => {
    const notesAnswer = http.get('/api/notes', () => HttpResponse.json([]));
    const tasksAnswer = http.get('/api/tasks', () => HttpResponse.json([]));
    const notes = aModule('notes', {
      routes: [
        { path: '/notes', name: 'notes', icon: 'book', page: notesPage },
      ],
      messages: { 'en-US': { 'menu.notes': 'Notes' } },
      fakeApi: [notesAnswer],
    });
    const tasks = aModule('tasks', {
      routes: [{ path: '/tasks', name: 'tasks', page: tasksPage }],
      messages: {
        'en-US': { 'menu.tasks': 'Tasks' },
        'zh-CN': { 'menu.tasks': '任务' },
      },
      fakeApi: [tasksAnswer],
    });

    const app = register([notes, tasks]);

    expect(app.routes).toEqual([...notes.routes, ...tasks.routes]);
    expect(app.messages).toEqual({
      'en-US': { 'menu.notes': 'Notes', 'menu.tasks': 'Tasks' },
      'zh-CN': { 'menu.tasks': '任务' },
    });
    expect(app.fakeApi).toEqual([notesAnswer, tasksAnswer]);
  });
});

// Plan 4, Step 5 (P4-AD1): a module may provide the app's session (who is
// logged in, logging out, the login page); the registry gives the app the
// first listed one's, and none when no module provides one (upstream's fake
// login then stays).
describe('register: the session', () => {
  const it = taggedIt('WACC.D1.VI.J2.A2');

  const session = {
    currentUser: async () => ({ name: 'tony-stark', access: 'admin' }),
    logOut: async () => {},
    loginPath: '/login',
  };

  it("gives the app the first listed module's session", () => {
    const app = register([
      aModule('notes'),
      aModule('accounts', { session }),
      aModule('other', { session: { ...session, loginPath: '/elsewhere' } }),
    ]);

    expect(app.session).toBe(session);
  });

  it('gives none when no module provides one', () => {
    expect(register([aModule('notes')]).session).toBeUndefined();
  });
});

describe('mergeMessages', () => {
  const it = taggedIt('WMOD.D1.DV.J1.A2');

  const languages: Record<string, LocaleInfo> = {
    'en-US': {
      messages: { 'menu.welcome': 'Welcome' },
      antd: {},
      dayjsLocale: 'en',
    },
    'zh-CN': {
      messages: { 'menu.welcome': '欢迎' },
      antd: {},
      dayjsLocale: 'zh-cn',
    },
  };

  it("adds the modules' translations to each language, keeping upstream's", () => {
    const merged = mergeMessages(languages, {
      'en-US': { 'menu.notes': 'Notes' },
      'zh-CN': { 'menu.notes': '笔记' },
    });

    expect(merged['en-US'].messages).toEqual({
      'menu.welcome': 'Welcome',
      'menu.notes': 'Notes',
    });
    expect(merged['zh-CN'].messages).toEqual({
      'menu.welcome': '欢迎',
      'menu.notes': '笔记',
    });
  });

  it('uses English for a language the modules have no translation in, so no text shows as its id', () => {
    const merged = mergeMessages(languages, {
      'en-US': { 'menu.notes': 'Notes' },
    });

    expect(merged['zh-CN'].messages['menu.notes']).toBe('Notes');
  });

  it('changes nothing it is given', () => {
    mergeMessages(languages, { 'en-US': { 'menu.notes': 'Notes' } });

    expect(languages['en-US'].messages).toEqual({ 'menu.welcome': 'Welcome' });
  });
});
