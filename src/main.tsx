import { createRoot } from "react-dom/client";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/dm-serif-text/latin-400-italic.css";
import App from "./App";
import { Projection } from "./stage/Stage";
import "./style.css";
const query = new URLSearchParams(location.search),
  practice = query.has("ensayo");
createRoot(document.getElementById("root")!).render(
  query.has("pantalla") ? (
    <Projection practice={practice} />
  ) : (
    <App practice={practice} />
  ),
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("./sw.js");
  });
