import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { warmUpServer } from "./lib/api";

// Wake up the backend server immediately so login/signup is fast
warmUpServer();

createRoot(document.getElementById("root")!).render(<App />);
