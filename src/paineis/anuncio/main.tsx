import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../index.css";
import "../../estilo.css";
import "../painel.css";
import { Anuncio } from "./Anuncio";

createRoot(document.getElementById("root")!).render(<StrictMode><Anuncio /></StrictMode>);
