import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../index.css";
import "../../estilo.css";
import "../painel.css";
import { Empresas } from "./Empresas";

createRoot(document.getElementById("root")!).render(<StrictMode><Empresas /></StrictMode>);
