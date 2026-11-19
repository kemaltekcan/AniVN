import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/components.css";
import "./styles/screens.css";
import "./styles/profile.css";
import "./styles/social.css";
import "./styles/messages.css";
import "./styles/notifications.css";
import "./styles/reports.css";
import "./styles/moderation.css";
import "./styles/post-images.css";
import { AuthProvider } from "./features/auth/AuthProvider";
import { Root } from "./Root";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <Root />
    </AuthProvider>
  </StrictMode>,
);
