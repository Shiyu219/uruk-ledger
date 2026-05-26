/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DATA_MODE?: "cloud" | "local";
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
