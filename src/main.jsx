import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Bell, Box, Clock3, Gauge, MapPin, PackageCheck, Search, Truck, Wifi, Menu } from "lucide-react";
import "./styles.css";

function App() {
  const [vehicles, setVehicles] = useState([]);
  const [summary, setSummary] = useState({ total: 0, moving: 0, delayed: 0, atStop: 0 });
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [updated, setUpdated] = useState(new Date());

  useEffect(() => {
    fetch("/api/vehicles").then(r => r.json()).then(setVehicles).catch(() => {});
    fetch("/api/summary").then(r => r.json()).then(setSummary).catch(() => {});
    const stream = new EventSource("/api/live");
    stream.onmessage = e => {
      const data = JSON.parse(e.data);
      setVehicles(data.vehicles);
      setSummary({
        total: data.vehicles.length,
        moving: data.vehicles.filter(v => ["In Transit", "On Schedule"].includes(v.status)).length,
        delayed: data.vehicles.filter(v => v.status === "Delayed").length,
        atStop: data.vehicles.filter(v => v.status === "At Stop").length
      });
      setUpdated(new Date(data.updatedAt));
    };
    return () => stream.close();
  }, []);

  const visible = useMemo(() => vehicles.filter(v => {
    const matches = `${v.id} ${v.driver} ${v.route} ${v.load}`.toLowerCase().includes(query.toLowerCase());
    return matches && (filter === "All" || v.status === filter);
  }), [vehicles, query, filter]);

  const active = selected || visible[0];
  const statusClass = s => s.toLowerCase().replaceAll(" ", "-");

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">G</div><div><b>GeethSai</b><small>TRANSPORT CLOUD</small></div></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>
        <a className="nav-item active"><Gauge size={18}/> Overview</a>
        <a className="nav-item"><Truck size={18}/> Fleet</a>
        <a className="nav-item"><MapPin size={18}/> Live tracking</a>
        <a className="nav-item"><PackageCheck size={18}/> Shipments</a>
        <a className="nav-item"><Activity size={18}/> Analytics</a>
      </nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><Wifi size={17}/></div><b>System operational</b><p>All tracking services are responding normally.</p><span className="online-dot"/> All systems online</div><div className="profile"><div className="avatar">GS</div><div><b>GeethSai Admin</b><small>Fleet administrator</small></div><span className="more">•••</span></div></div>
    </aside>

    <main className="main">
      <header className="topbar"><div className="crumb"><Menu className="mobile-menu" size={20}/> Operations <span>/</span> Overview</div><div className="top-actions"><span className="live-pill"><i/> LIVE DATA</span><button className="icon-btn"><Bell size={18}/><em/></button><div className="avatar small">GS</div></div></header>
      <section className="content">
        <div className="heading-row"><div><div className="eyebrow">MONDAY, DECEMBER 30, 2026</div><h1>Transport overview</h1><p className="subheading">Monitor your fleet, shipments, and delivery performance in one place.</p></div><button className="date-button"><Clock3 size={16}/> Last 24 hours</button></div>
        <div className="metric-grid">
          <Metric icon={<Truck/>} label="Total vehicles" value={summary.total} note="Fleet registered" trend="Fleet size" color="blue"/>
          <Metric icon={<Activity/>} label="Active vehicles" value={summary.moving} note="Currently on the road" trend="Live status" color="green"/>
          <Metric icon={<AlertTriangle/>} label="Delayed vehicles" value={summary.delayed} note="Require attention" trend="Monitor" color="orange"/>
          <Metric icon={<Box/>} label="At stops" value={summary.atStop} note="Loading or resting" trend="Current" color="purple"/>
        </div>
        <div className="section-heading"><div><h2>Fleet activity</h2><p>Live status and location of your vehicles</p></div><div className="updated"><span className="pulse"/> Updated {updated.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit",second:"2-digit"})}</div></div>
        <div className="dashboard-grid">
          <section className="panel fleet-panel">
            <div className="panel-header"><div><h3>Vehicle list</h3><p>{visible.length} vehicles displayed</p></div><div className="search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search vehicles..."/></div></div>
            <div className="filters">{["All","In Transit","On Schedule","Delayed","At Stop"].map(f=><button key={f} onClick={()=>setFilter(f)} className={filter===f?"selected":""}>{f}</button>)}</div>
            <div className="vehicle-list">{visible.map(v=><button className={`vehicle-row ${active?.id===v.id?"chosen":""}`} key={v.id} onClick={()=>setSelected(v)}>
              <div className="vehicle-icon"><Truck size={19}/></div><div className="vehicle-main"><b>{v.id}</b><span>{v.driver}</span><small>{v.route}</small></div><div className="vehicle-progress"><div className={`status ${statusClass(v.status)}`}>{v.status}</div><div className="progress-track"><i style={{width:`${v.progress}%`}}/></div><small>{v.progress}% complete</small></div><div className="speed"><b>{v.speed}</b><small>km/h</small></div>
            </button>)}</div>
          </section>
          <section className="panel detail-panel">
            <div className="panel-header"><div><h3>Vehicle details</h3><p>Selected vehicle information</p></div><button className="more-btn">•••</button></div>
            {active ? <><div className="detail-title"><div className="detail-truck"><Truck size={25}/></div><div><h2>{active.id}</h2><p>{active.driver}</p></div><span className={`status ${statusClass(active.status)}`}>{active.status}</span></div>
              <div className="route-card"><div className="route-line"><div className="route-point start"/><div className="route-stem"/><div className="route-point end"/></div><div className="route-names"><div><small>ORIGIN</small><b>{active.origin}</b></div><div><small>DESTINATION</small><b>{active.destination}</b></div></div><div className="route-foot"><span>Route progress</span><b>{active.progress}%</b></div><div className="big-progress"><i style={{width:`${active.progress}%`}}/></div></div>
              <div className="detail-stats"><div><small><Gauge size={14}/> Current speed</small><b>{active.speed} <span>km/h</span></b></div><div><small><Clock3 size={14}/> Estimated arrival</small><b>{active.eta}</b></div><div><small><Box size={14}/> Cargo</small><b>{active.load}</b></div><div><small><MapPin size={14}/> Last update</small><b>{active.lastUpdate}</b></div></div>
            </> : <div className="empty">No vehicles match your search.</div>}
          </section>
        </div>
        <footer>© 2026 GeethSai Transport Cloud <span>Demo telemetry is simulated and is not connected to physical GPS devices.</span></footer>
      </section>
    </main>
  </div>;
}

function Metric({icon,label,value,note,trend,color}) {
  return <div className="metric-card"><div className={`metric-icon ${color}`}>{icon}</div><div className="metric-label">{label}</div><div className="metric-value">{value}</div><div className="metric-note">{note}</div><div className="metric-trend">{trend}</div></div>;
}
createRoot(document.getElementById("root")).render(<App/>);