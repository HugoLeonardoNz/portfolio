import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../index.css";
import "../../estilo.css";
import "../painel.css";
import { Recompra } from "./Recompra";

createRoot(document.getElementById("root")!).render(<StrictMode><Recompra /></StrictMode>);
