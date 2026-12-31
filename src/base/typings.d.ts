declare module '*.css';
declare module '*.less';
declare module '*.scss';
declare module '*.sass';
declare module '*.svg';
declare module '*.png';
declare module '*.jpg';
declare module '*.jpeg';
declare module '*.gif';
declare module '*.bmp';
declare module '*.tiff';
declare module '*.md' {
  const content: string;
  export default content;
}
declare module 'mockjs';

declare const __APP_VERSION__: string;
// Filled in by vite.config.ts's `define` since plan 2's Step 7, where Umi's
// and Utoo's versions were (Decision 24).
declare const __VITE_VERSION__: string;
declare const __REACT_ROUTER_VERSION__: string;
