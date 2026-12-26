import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../index.css";
import "../../estilo.css";
import "../painel.css";
import { BandaLarga } from "./BandaLarga";

createRoot(document.getElementById("root")!).render(<StrictMode><BandaLarga /></StrictMode>);
