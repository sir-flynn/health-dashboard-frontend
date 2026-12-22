import "@fontsource-variable/overpass/wght.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import "./styles/base.css";
import "./styles/sea.css";
import "./styles/boat.css";
import "./styles/home.css";
import "./styles/heart.css";
import "./styles/exercise.css";
import "./styles/timers.css";
import "./styles/plan.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
