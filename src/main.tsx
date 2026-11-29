import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import Shell from "./Shell";
import { StoreProvider } from "./store";
import { WorkflowStoreProvider } from "./workflowStore";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <StoreProvider>
        <WorkflowStoreProvider>
          <Shell />
        </WorkflowStoreProvider>
      </StoreProvider>
    </BrowserRouter>
  </StrictMode>,
);
