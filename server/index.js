import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const port = Number(process.env.PORT || 8080);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, "../dist");

app.use(express.json());

let vehicles = [
  { id: "GS-2041", driver: "Arjun Kumar", route: "Hyderabad → Bengaluru", origin: "Hyderabad", destination: "Bengaluru", status: "In Transit", speed: 68, progress: 72, eta: "2h 15m", load: "Electronics", lastUpdate: "Just now" },
  { id: "GS-2042", driver: "Ravi Teja", route: "Chennai → Hyderabad", origin: "Chennai", destination: "Hyderabad", status: "In Transit", speed: 54, progress: 48, eta: "4h 40m", load: "Textiles", lastUpdate: "Just now" },
  { id: "GS-2043", driver: "Kiran Reddy", route: "Pune → Mumbai", origin: "Pune", destination: "Mumbai", status: "On Schedule", speed: 72, progress: 86, eta: "55m", load: "Auto parts", lastUpdate: "1 min ago" },
  { id: "GS-2044", driver: "Suresh Naidu", route: "Vijayawada → Hyderabad", origin: "Vijayawada", destination: "Hyderabad", status: "Delayed", speed: 22, progress: 34, eta: "3h 20m", load: "FMCG", lastUpdate: "2 min ago" },
  { id: "GS-2045", driver: "Manoj Singh", route: "Bengaluru → Chennai", origin: "Bengaluru", destination: "Chennai", status: "On Schedule", speed: 61, progress: 61, eta: "2h 50m", load: "Machinery", lastUpdate: "Just now" },
  { id: "GS-2046", driver: "Vamsi Krishna", route: "Nagpur → Pune", origin: "Nagpur", destination: "Pune", status: "At Stop", speed: 0, progress: 28, eta: "5h 10m", load: "Pharmaceuticals", lastUpdate: "5 min ago" }
];

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "geethsai-transport-api" }));
app.get("/api/vehicles", (_req, res) => res.json(vehicles));
app.get("/api/summary", (_req, res) => {
  res.json({
    total: vehicles.length,
    moving: vehicles.filter(v => v.status === "In Transit" || v.status === "On Schedule").length,
    delayed: vehicles.filter(v => v.status === "Delayed").length,
    atStop: vehicles.filter(v => v.status === "At Stop").length
  });
});

// Demonstration-only live updates. Values are simulated, not GPS telemetry.
app.get("/api/live", (req, res) => {
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "Connection": "keep-alive"
  });
  res.flushHeaders?.();
  const send = () => {
    vehicles = vehicles.map(v => {
      if (v.status === "At Stop") return { ...v, lastUpdate: "Just now" };
      const speed = Math.max(25, Math.min(88, v.speed + Math.round((Math.random() - 0.5) * 8)));
      return { ...v, speed, progress: Math.min(99, v.progress + (Math.random() > 0.45 ? 1 : 0)), lastUpdate: "Just now" };
    });
    res.write(`data: ${JSON.stringify({ vehicles, updatedAt: new Date().toISOString() })}\n\n`);
  };
  send();
  const timer = setInterval(send, 5000);
  req.on("close", () => clearInterval(timer));
});

app.use(express.static(distPath));
app.get("*", (_req, res) => res.sendFile(path.join(distPath, "index.html")));

app.listen(port, "0.0.0.0", () => {
  console.log(`GeethSai Transport app listening on port ${port}`);
});