// The layout settings (plan 2, Step 5; Decision 5): a small React context for
// the browser's own choices Umi kept in its `initialState`, the layout's
// look (`settings`, starting as config/defaultSettings.ts) and whether the
// settings drawer is open. Kept apart from the logged-in person, which comes
// from the server (./../auth/currentUser).
import type { Settings as ProSettings } from '@ant-design/pro-components';
import {
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from 'react';
import defaultSettings from '../../../config/defaultSettings';

// ProComponents' own settings type, as Umi's initialState typed them
// (Partial<Settings>, upstream's getInitialState), plus the logo's address.
type Settings = Partial<ProSettings> & { logo?: string };

type LayoutSettingsValue = {
  settings: Settings;
  setSettings: (settings: Settings) => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
};

const LayoutSettingsContext = createContext<LayoutSettingsValue | undefined>(
  undefined,
);

export function LayoutSettingsProvider({ children }: { children: ReactNode }) {
  // Cast as upstream's getInitialState cast it (defaultSettings is typed as
  // ProLayout's props).
  const [settings, setSettings] = useState<Settings>(
    defaultSettings as Settings,
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const value = useMemo(
    () => ({ settings, setSettings, drawerOpen, setDrawerOpen }),
    [settings, drawerOpen],
  );
  return (
    <LayoutSettingsContext.Provider value={value}>
      {children}
    </LayoutSettingsContext.Provider>
  );
}

export function useLayoutSettings() {
  const value = useContext(LayoutSettingsContext);
  if (!value) {
    throw new Error(
      'useLayoutSettings needs a LayoutSettingsProvider above it',
    );
  }
  return value;
}
