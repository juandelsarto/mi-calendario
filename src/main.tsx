import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "@/app";
import { DataSourceProvider } from "@/data/data-source-provider";
import { EmbedProvider } from "@/embed/embed-context";

import "@/index.css";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <DataSourceProvider>
      <EmbedProvider>
        <App />
      </EmbedProvider>
    </DataSourceProvider>
  </StrictMode>,
);
