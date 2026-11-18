"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { activityNames } from "@/lib/activity-schema";
type Event = { id: string; sessionId: string | null; name: string; path: string; identifier: string | null; source: string; createdAt: string; device: string; country: string | null };
export function ActivityMonitor() {
  const [events, setEvents] = useState<Event[]>([]), [active, setActive] = useState(0), [paused, setPaused] = useState(false), [grouped, setGrouped] = useState(false), [q, setQ] = useState(""), [name, setName] = useState(""), [filter, setFilter] = useState(""), [cursor, setCursor] = useState<string | null>(null), [connection, setConnection] = useState("Connecting…"), [error, setError] = useState(""), [notify, setNotify] = useState(false);
  const transport = useRef("polling"), previous = useRef<string | null>(null), loading = useRef(false);
  const load = useCallback(async (older = false) => {
    if (loading.current) return; loading.current = true;
    try {
      const params = new URLSearchParams(); if (q) params.set("q", q); if (name) params.set("name", name); if (older && cursor) params.set("cursor", cursor);
      const response = await fetch(`/api/admin/activity?${params}`, { cache: "no-store" }); const result = await response.json();
      if (!response.ok) {if(response.status===403){setEvents([]);setActive(0);}throw new Error(result.error || "Activity is unavailable.");}
      transport.current = result.transport; setActive(result.active); setCursor(result.nextCursor); setError("");
      if (older) setEvents(rows => [...rows, ...result.events].filter((r, i, all) => all.findIndex(x => x.id === r.id) === i)); else setEvents(result.events);
      if (notify && previous.current && result.events[0]?.id !== previous.current && Notification.permission === "granted") new Notification("FORME. visitor activity", { body: "New website activity is available in the control center." });
      previous.current = result.events[0]?.id || null;
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load activity."); }
    finally { loading.current = false; }
  }, [q, name, cursor, notify]);
  const loadRef = useRef(load); loadRef.current = load;
  useEffect(() => { loadRef.current(); }, [q, name]);
  useEffect(() => {
    if (paused) return;
    let client: import("ably").Realtime | undefined, disposed = false;
    const timer = setInterval(() => loadRef.current(), 4000);
    (async () => {
      const response = await fetch("/api/admin/activity", { cache: "no-store" }); if (!response.ok) return;
      const result = await response.json();
      if (result.transport !== "ably") { setConnection("Polling every 4 seconds · managed streaming not connected"); return; }
      const Ably = await import("ably"); if (disposed) return;
      client = new Ably.Realtime({ authUrl: "/api/admin/activity/token", authMethod: "POST" });
      client.connection.on(change => setConnection(`Managed stream: ${change.current}`));
      await client.channels.get("forme:activity").subscribe("activity", () => loadRef.current());
    })().catch(() => setConnection("Streaming unavailable · polling every 4 seconds"));
    return () => { disposed = true; clearInterval(timer); client?.close(); };
  }, [paused]);
  const groups = grouped ? [...new Set(events.map(e => e.sessionId || "Server"))].map(id => ({ id, rows: events.filter(e => (e.sessionId || "Server") === id) })) : [{ id: "All activity", rows: events }];
  return <section><h2>Live activity</h2><p className="small muted">{paused ? "Display paused" : connection} · {active} active in the last 2 minutes · History retained for 7 days</p>
    <form className="activity-controls" onSubmit={e => { e.preventDefault(); setQ(filter); }}><label className="field">Search session, page or identifier<input className="input" value={filter} onChange={e => setFilter(e.target.value)} maxLength={80}/></label><button className="button secondary">Search history</button><label className="field">Event<select className="input" value={name} onChange={e => setName(e.target.value)}><option value="">All events</option>{activityNames.map(n => <option key={n}>{n}</option>)}</select></label></form>
    <div className="activity-controls"><button className="button secondary" onClick={() => setPaused(!paused)}>{paused ? "Resume display" : "Pause display"}</button><button className="button secondary" aria-pressed={grouped} onClick={() => setGrouped(!grouped)}>{grouped ? "Show all sessions" : "Group by session"}</button><button className="link" onClick={async () => { if (!("Notification" in window)) { setError("Browser notifications are unavailable."); return; } const permission = await Notification.requestPermission(); setNotify(permission === "granted" && !notify); }}>{notify ? "Disable notifications" : "Enable notifications"}</button></div>
    {error && <p className="error" role="alert">{error} <a className="link" href="/admin">Verify access again</a></p>}
    {!events.length ? <p>No visitor activity recorded for these filters.</p> : groups.map(group => <section key={group.id}>{grouped && <h3 className="activity-session">Session {group.id}</h3>}<div className="table-wrap"><table><thead><tr>{["Time (UTC)", "Anonymous session", "Event / source", "Page / identifier", "Device / country"].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{group.rows.map(event => <tr key={event.id}><td>{event.createdAt.replace("T", " ").slice(0, 19)}</td><td><span className="activity-session">{event.sessionId || "Server"}</span></td><td>{event.name}<br/><small>{event.source}</small></td><td>{event.path}<br/><small>{event.identifier}</small></td><td>{event.device} · {event.country || "Not available"}</td></tr>)}</tbody></table></div></section>)}
    {cursor && <button className="button secondary" onClick={() => { setPaused(true); load(true); }}>Load older activity</button>}
  </section>;
}
