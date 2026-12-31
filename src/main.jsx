import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity, AlertTriangle, ArrowUpRight, Bell, Box, Clock3,
  Gauge, MapPin, PackageCheck, Search, Truck, Wifi, Menu,
  LayoutDashboard, Plus, Edit, Trash2, X, Users, Fuel,
  Wrench, BarChart3, CheckCircle, Eye, Navigation
} from "lucide-react";
import "./styles.css";

function App() {
  const [vehicles, setVehicles] = useState([]);
  const [summary, setSummary] = useState({
    total: 0, moving: 0, delayed: 0, atStop: 0
  });

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [updated, setUpdated] = useState(new Date());

  const [page, setPage] = useState("Overview");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [notifications, setNotifications] = useState(false);

  const [form, setForm] = useState({
    id: "",
    driver: "",
    route: "",
    origin: "",
    destination: "",
    status: "On Schedule",
    progress: 0,
    speed: 0,
    eta: "Not available",
    load: "General Cargo",
    lastUpdate: "Just now"
  });

  const [shipments, setShipments] = useState([
    { id: "SHP-1001", customer: "ABC Logistics", destination: "Hyderabad", status: "In Transit" },
    { id: "SHP-1002", customer: "Global Traders", destination: "Chennai", status: "Delivered" },
    { id: "SHP-1003", customer: "Prime Industries", destination: "Bangalore", status: "Pending" }
  ]);

  useEffect(() => {
    fetch("/api/vehicles")
      .then(r => r.json())
      .then(data => {
        setVehicles(data);
        calculateSummary(data);
      })
      .catch(() => {});

    fetch("/api/summary")
      .then(r => r.json())
      .then(setSummary)
      .catch(() => {});

    const stream = new EventSource("/api/live");

    stream.onmessage = e => {
      const data = JSON.parse(e.data);
      setVehicles(data.vehicles);
      calculateSummary(data.vehicles);
      setUpdated(new Date(data.updatedAt));
    };

    return () => stream.close();
  }, []);

  function calculateSummary(data) {
    setSummary({
      total: data.length,
      moving: data.filter(v =>
        ["In Transit", "On Schedule"].includes(v.status)
      ).length,
      delayed: data.filter(v => v.status === "Delayed").length,
      atStop: data.filter(v => v.status === "At Stop").length
    });
  }

  const visible = useMemo(() => vehicles.filter(v => {
    const matches =
      `${v.id} ${v.driver} ${v.route} ${v.load}`
        .toLowerCase()
        .includes(query.toLowerCase());

    return matches && (filter === "All" || v.status === filter);
  }), [vehicles, query, filter]);

  const active = vehicles.find(v => v.id === selected?.id) || selected || visible[0];

  const statusClass = s =>
    (s || "").toLowerCase().replaceAll(" ", "-");

  function navigate(name) {
    setPage(name);
    setSelected(null);
    setNotifications(false);
  }

  function openAdd() {
    setEditing(null);
    setForm({
      id: "",
      driver: "",
      route: "",
      origin: "",
      destination: "",
      status: "On Schedule",
      progress: 0,
      speed: 0,
      eta: "Not available",
      load: "General Cargo",
      lastUpdate: "Just now"
    });
    setModal(true);
  }

  function openEdit(vehicle) {
    setEditing(vehicle.id);
    setForm({ ...vehicle });
    setModal(true);
  }

  function saveVehicle(e) {
    e.preventDefault();

    if (!form.id || !form.driver || !form.origin || !form.destination) {
      alert("Please fill in all required fields.");
      return;
    }

    const vehicle = {
      ...form,
      route: `${form.origin} → ${form.destination}`,
      progress: Number(form.progress),
      speed: Number(form.speed)
    };

    let updatedVehicles;

    if (editing) {
      updatedVehicles = vehicles.map(v =>
        v.id === editing ? vehicle : v
      );
    } else {
      if (vehicles.some(v => v.id === vehicle.id)) {
        alert("Vehicle ID already exists.");
        return;
      }
      updatedVehicles = [...vehicles, vehicle];
    }

    setVehicles(updatedVehicles);
    calculateSummary(updatedVehicles);
    setSelected(vehicle);
    setModal(false);
  }

  function deleteVehicle(id) {
    if (!window.confirm(`Delete vehicle ${id}?`)) return;

    const updatedVehicles = vehicles.filter(v => v.id !== id);

    setVehicles(updatedVehicles);
    calculateSummary(updatedVehicles);
    setSelected(null);
  }

  function addShipment() {
    const id = `SHP-${Date.now().toString().slice(-6)}`;
    const customer = prompt("Enter customer name:");
    if (!customer) return;

    const destination = prompt("Enter destination:");
    if (!destination) return;

    setShipments(prev => [
      ...prev,
      { id, customer, destination, status: "Pending" }
    ]);
  }

  function updateShipment(id) {
    setShipments(prev => prev.map(s =>
      s.id === id
        ? { ...s, status: s.status === "Pending" ? "In Transit" :
          s.status === "In Transit" ? "Delivered" : "Pending" }
        : s
    ));
  }

  const menu = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Fleet", icon: Truck },
    { name: "Live Tracking", icon: MapPin },
    { name: "Shipments", icon: PackageCheck },
    { name: "Analytics", icon: BarChart3 }
  ];

  return (
    <div className="app-shell">

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">G</div>
          <div>
            <b>GeethSai</b>
            <small>TRANSPORT CLOUD</small>
          </div>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav>
          {menu.map(item => (
            <button
              key={item.name}
              className={`nav-item ${page === item.name ? "active" : ""}`}
              onClick={() => navigate(item.name)}
            >
              <item.icon size={18} />
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><Wifi size={17} /></div>
            <b>System operational</b>
            <p>All tracking services are responding normally.</p>
            <span><i className="online-dot" /> All systems online</span>
          </div>

          <div className="profile">
            <div className="avatar">GS</div>
            <div>
              <b>GeethSai Admin</b>
              <small>Fleet administrator</small>
            </div>
            <span className="more">•••</span>
          </div>
        </div>
      </aside>

      <main className="main">

        <header className="topbar">
          <div className="crumb">
            <Menu className="mobile-menu" size={20} />
            Operations <span>/</span> {page}
          </div>

          <div className="top-actions">
            <span className="live-pill"><i /> LIVE DATA</span>

            <button
              className="icon-btn"
              onClick={() => setNotifications(!notifications)}
              title="Notifications"
            >
              <Bell size={18} />
              <em />
            </button>

            <div className="avatar small">GS</div>
          </div>
        </header>

        <section className="content">

          {page === "Overview" && (
            <Overview
              summary={summary}
              vehicles={visible}
              active={active}
              setSelected={setSelected}
              setFilter={setFilter}
              filter={filter}
              query={query}
              setQuery={setQuery}
              updated={updated}
              statusClass={statusClass}
              navigate={navigate}
            />
          )}

          {page === "Fleet" && (
            <section>
              <div className="heading-row">
                <div>
                  <div className="eyebrow">FLEET MANAGEMENT</div>
                  <h1>Vehicle Management</h1>
                  <p className="subheading">
                    Manage your transport fleet and vehicle information.
                  </p>
                </div>

                <button className="primary-btn" onClick={openAdd}>
                  <Plus size={16} /> Add Vehicle
                </button>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h3>Registered Vehicles</h3>
                    <p>{vehicles.length} vehicles registered</p>
                  </div>

                  <div className="search">
                    <Search size={16} />
                    <input
                      placeholder="Search vehicles..."
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                    />
                  </div>
                </div>

                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Vehicle ID</th>
                        <th>Driver</th>
                        <th>Route</th>
                        <th>Status</th>
                        <th>Progress</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {visible.map(v => (
                        <tr key={v.id}>
                          <td><b>{v.id}</b></td>
                          <td>{v.driver}</td>
                          <td>{v.route}</td>
                          <td>
                            <span className={`status ${statusClass(v.status)}`}>
                              {v.status}
                            </span>
                          </td>
                          <td>{v.progress}%</td>
                          <td className="action-buttons">
                            <button onClick={() => {
                              setSelected(v);
                              navigate("Overview");
                            }} title="View">
                              <Eye size={16} />
                            </button>

                            <button onClick={() => openEdit(v)} title="Edit">
                              <Edit size={16} />
                            </button>

                            <button onClick={() => deleteVehicle(v.id)} title="Delete">
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}

                      {visible.length === 0 && (
                        <tr><td colSpan="6">No vehicles found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {page === "Live Tracking" && (
            <section>
              <div className="heading-row">
                <div>
                  <div className="eyebrow">REAL-TIME MONITORING</div>
                  <h1>Live Vehicle Tracking</h1>
                  <p className="subheading">
                    Monitor vehicle movement and journey progress.
                  </p>
                </div>
              </div>

              <div className="tracking-grid">
                {vehicles.map(v => (
                  <div className="panel tracking-card" key={v.id}>
                    <div className="tracking-icon">
                      <Navigation size={22} />
                    </div>
                    <h3>{v.id}</h3>
                    <p>{v.driver}</p>
                    <div className="tracking-route">
                      <MapPin size={15} /> {v.origin} → {v.destination}
                    </div>
                    <div className="route-foot">
                      <span>Journey completed</span>
                      <b>{v.progress}%</b>
                    </div>
                    <div className="big-progress">
                      <i style={{ width: `${v.progress}%` }} />
                    </div>
                    <span className={`status ${statusClass(v.status)}`}>
                      {v.status}
                    </span>
                  </div>
                ))}
              </div>

              {vehicles.length === 0 && (
                <div className="empty">No vehicle tracking data available.</div>
              )}
              <p className="subheading">
                GPS locations are simulated using your existing demo telemetry.
              </p>
            </section>
          )}

          {page === "Shipments" && (
            <section>
              <div className="heading-row">
                <div>
                  <div className="eyebrow">LOGISTICS OPERATIONS</div>
                  <h1>Shipment Management</h1>
                  <p className="subheading">
                    Manage customer shipments and delivery status.
                  </p>
                </div>

                <button className="primary-btn" onClick={addShipment}>
                  <Plus size={16} /> New Shipment
                </button>
              </div>

              <div className="metric-grid">
                <Metric icon={<PackageCheck />} label="Total Shipments"
                  value={shipments.length} color="blue" />
                <Metric icon={<CheckCircle />} label="Delivered"
                  value={shipments.filter(s => s.status === "Delivered").length}
                  color="green" />
                <Metric icon={<Truck />} label="In Transit"
                  value={shipments.filter(s => s.status === "In Transit").length}
                  color="purple" />
                <Metric icon={<Clock3 />} label="Pending"
                  value={shipments.filter(s => s.status === "Pending").length}
                  color="orange" />
              </div>

              <div className="panel">
                <div className="panel-header">
                  <div>
                    <h3>Shipment Records</h3>
                    <p>Manage all customer deliveries</p>
                  </div>
                </div>

                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Shipment ID</th>
                        <th>Customer</th>
                        <th>Destination</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {shipments.map(s => (
                        <tr key={s.id}>
                          <td><b>{s.id}</b></td>
                          <td>{s.customer}</td>
                          <td>{s.destination}</td>
                          <td>
                            <span className={`status ${statusClass(s.status)}`}>
                              {s.status}
                            </span>
                          </td>
                          <td>
                            <button
                              className="secondary-btn"
                              onClick={() => updateShipment(s.id)}
                            >
                              Update Status
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {page === "Analytics" && (
            <section>
              <div className="heading-row">
                <div>
                  <div className="eyebrow">BUSINESS INTELLIGENCE</div>
                  <h1>Fleet Analytics</h1>
                  <p className="subheading">
                    Understand your fleet's operational performance.
                  </p>
                </div>
              </div>

              <div className="metric-grid">
                <Metric icon={<Truck />} label="Total Fleet"
                  value={summary.total} color="blue" />
                <Metric icon={<Activity />} label="Active Fleet"
                  value={summary.moving} color="green" />
                <Metric icon={<AlertTriangle />} label="Delayed"
                  value={summary.delayed} color="orange" />
                <Metric icon={<Gauge />} label="At Stops"
                  value={summary.atStop} color="purple" />
              </div>

              <div className="panel analytics-panel">
                <div className="panel-header">
                  <div>
                    <h3>Vehicle Status Distribution</h3>
                    <p>Current fleet status breakdown</p>
                  </div>
                </div>

                {[
                  ["In Transit", vehicles.filter(v => v.status === "In Transit").length],
                  ["On Schedule", vehicles.filter(v => v.status === "On Schedule").length],
                  ["Delayed", summary.delayed],
                  ["At Stop", summary.atStop]
                ].map(([name, value]) => (
                  <div className="analytics-row" key={name}>
                    <div className="analytics-label">
                      <span>{name}</span>
                      <b>{value}</b>
                    </div>
                    <div className="big-progress">
                      <i style={{
                        width: `${summary.total ? value / summary.total * 100 : 0}%`
                      }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

        </section>

        <footer>
          © 2026 GeethSai Transport Cloud
          <span>Demo telemetry is simulated and is not connected to physical GPS devices.</span>
        </footer>
      </main>

      {notifications && (
        <div className="notification-panel">
          <div className="notification-header">
            <b>Notifications</b>
            <button onClick={() => setNotifications(false)}><X size={17} /></button>
          </div>

          {summary.delayed > 0 ? (
            <p><AlertTriangle size={16} /> {summary.delayed} delayed vehicles need attention.</p>
          ) : (
            <p><CheckCircle size={16} /> No delayed vehicles currently reported.</p>
          )}

          <p><Activity size={16} /> Fleet data is being monitored.</p>
        </div>
      )}

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <form className="vehicle-modal" onClick={e => e.stopPropagation()}
            onSubmit={saveVehicle}>

            <div className="modal-heading">
              <div>
                <h2>{editing ? "Edit Vehicle" : "Add New Vehicle"}</h2>
                <p>Enter vehicle information below.</p>
              </div>
              <button type="button" onClick={() => setModal(false)}>
                <X size={20} />
              </button>
            </div>

            <label>Vehicle ID *</label>
            <input required disabled={!!editing}
              value={form.id}
              onChange={e => setForm({ ...form, id: e.target.value })}
              placeholder="Example: TRK-1001" />

            <label>Driver Name *</label>
            <input required
              value={form.driver}
              onChange={e => setForm({ ...form, driver: e.target.value })}
              placeholder="Driver name" />

            <label>Origin *</label>
            <input required
              value={form.origin}
              onChange={e => setForm({ ...form, origin: e.target.value })}
              placeholder="Starting location" />

            <label>Destination *</label>
            <input required
              value={form.destination}
              onChange={e => setForm({ ...form, destination: e.target.value })}
              placeholder="Destination" />

            <label>Cargo</label>
            <input
              value={form.load}
              onChange={e => setForm({ ...form, load: e.target.value })}
              placeholder="Cargo description" />

            <label>Vehicle Status</label>
            <select value={form.status}
              onChange={e => setForm({ ...form, status: e.target.value })}>
              <option>On Schedule</option>
              <option>In Transit</option>
              <option>Delayed</option>
              <option>At Stop</option>
            </select>

            <label>Journey Progress (%)</label>
            <input type="number" min="0" max="100"
              value={form.progress}
              onChange={e => setForm({ ...form, progress: e.target.value })} />

            <label>Current Speed (km/h)</label>
            <input type="number" min="0"
              value={form.speed}
              onChange={e => setForm({ ...form, speed: e.target.value })} />

            <div className="modal-actions">
              <button type="button" className="secondary-btn"
                onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="primary-btn">
                {editing ? "Save Changes" : "Add Vehicle"}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}

function Overview({
  summary, vehicles, active, setSelected, setFilter,
  filter, query, setQuery, updated, statusClass, navigate
}) {
  return (
    <>
      <div className="heading-row">
        <div>
          <div className="eyebrow">
            {new Date().toLocaleDateString("en-US", {
              weekday: "long", month: "long", day: "numeric", year: "numeric"
            }).toUpperCase()}
          </div>
          <h1>Transport overview</h1>
          <p className="subheading">
            Monitor your fleet, shipments, and delivery performance in one place.
          </p>
        </div>
        <button className="date-button">
          <Clock3 size={16} /> Last 24 hours
        </button>
      </div>

      <div className="metric-grid">
        <Metric icon={<Truck />} label="Total vehicles"
          value={summary.total} note="Fleet registered" color="blue" />
        <Metric icon={<Activity />} label="Active vehicles"
          value={summary.moving} note="Currently on the road" color="green" />
        <Metric icon={<AlertTriangle />} label="Delayed vehicles"
          value={summary.delayed} note="Require attention" color="orange" />
        <Metric icon={<Box />} label="At stops"
          value={summary.atStop} note="Loading or resting" color="purple" />
      </div>

      <div className="section-heading">
        <div>
          <h2>Fleet activity</h2>
          <p>Live status and location of your vehicles</p>
        </div>
        <div className="updated">
          <span className="pulse" />
          Updated {updated.toLocaleTimeString()}
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="panel fleet-panel">
          <div className="panel-header">
            <div>
              <h3>Vehicle list</h3>
              <p>{vehicles.length} vehicles displayed</p>
            </div>
            <div className="search">
              <Search size={16} />
              <input value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search vehicles..." />
            </div>
          </div>

          <div className="filters">
            {["All", "In Transit", "On Schedule", "Delayed", "At Stop"].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={filter === f ? "selected" : ""}>
                {f}
              </button>
            ))}
          </div>

          <div className="vehicle-list">
            {vehicles.map(v => (
              <button className={`vehicle-row ${active?.id === v.id ? "chosen" : ""}`}
                key={v.id} onClick={() => setSelected(v)}>
                <div className="vehicle-icon"><Truck size={19} /></div>
                <div className="vehicle-main">
                  <b>{v.id}</b>
                  <span>{v.driver}</span>
                  <small>{v.route}</small>
                </div>
                <div className="vehicle-progress">
                  <div className={`status ${statusClass(v.status)}`}>{v.status}</div>
                  <div className="progress-track">
                    <i style={{ width: `${v.progress}%` }} />
                  </div>
                  <small>{v.progress}% complete</small>
                </div>
                <div className="speed">
                  <b>{v.speed}</b><small>km/h</small>
                </div>
              </button>
            ))}

            {vehicles.length === 0 && (
              <div className="empty">No vehicles available.</div>
            )}
          </div>
        </section>

        <section className="panel detail-panel">
          <div className="panel-header">
            <div>
              <h3>Vehicle details</h3>
              <p>Selected vehicle information</p>
            </div>
          </div>

          {active ? (
            <>
              <div className="detail-title">
                <div className="detail-truck"><Truck size={25} /></div>
                <div>
                  <h2>{active.id}</h2>
                  <p>{active.driver}</p>
                </div>
                <span className={`status ${statusClass(active.status)}`}>
                  {active.status}
                </span>
              </div>

              <div className="route-card">
                <div className="route-line">
                  <div className="route-point start" />
                  <div className="route-stem" />
                  <div className="route-point end" />
                </div>
                <div className="route-names">
                  <div><small>ORIGIN</small><b>{active.origin}</b></div>
                  <div><small>DESTINATION</small><b>{active.destination}</b></div>
                </div>
                <div className="route-foot">
                  <span>Route progress</span><b>{active.progress}%</b>
                </div>
                <div className="big-progress">
                  <i style={{ width: `${active.progress}%` }} />
                </div>
              </div>

              <div className="detail-stats">
                <div><small><Gauge size={14} /> Current speed</small>
                  <b>{active.speed} <span>km/h</span></b></div>
                <div><small><Clock3 size={14} /> Estimated arrival</small>
                  <b>{active.eta}</b></div>
                <div><small><Box size={14} /> Cargo</small>
                  <b>{active.load}</b></div>
                <div><small><MapPin size={14} /> Last update</small>
                  <b>{active.lastUpdate}</b></div>
              </div>
            </>
          ) : (
            <div className="empty">No vehicles available.</div>
          )}

          <div className="detail-footer">
            <button className="secondary-btn"
              onClick={() => navigate("Fleet")}>
              Manage Fleet <ArrowUpRight size={14} />
            </button>
          </div>
        </section>
      </div>
    </>
  );
}

function Metric({ icon, label, value, note, color }) {
  return (
    <div className="metric-card">
      <div className={`metric-icon ${color}`}>{icon}</div>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      <div className="metric-note">{note}</div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
