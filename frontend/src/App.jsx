import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { taskApi, groupApi } from "./services/api";

const ROW_H = 110;
const GROUP_H = 52;
const DAY_WIDTH = { week: 82, month: 32 };
const PAD_BEFORE_DAYS = 4;
const PAD_AFTER_DAYS = { week: 8, month: 16 };

const STATUS_ICON = { pending: "—", progress: "◷", done: "✓", blocked: "▣" };
const backendStatus = { pending: "Not Started", progress: "In Progress", done: "Completed", blocked: "Blocked" };
const backendPriority = { low: "Low", med: "Medium", high: "High" };
const statusKey = (value) => ({ "Not Started": "pending", "In Progress": "progress", Completed: "done", Blocked: "blocked" }[value] || value || "pending");
const priorityKey = (value) => ({ Low: "low", Medium: "med", High: "high", Critical: "high" }[value] || value || "med");

function startOfDay(date) { const d = new Date(date); d.setHours(0, 0, 0, 0); return d; }
function addDays(date, n) { const d = new Date(date); d.setDate(d.getDate() + n); return d; }
function dayDiff(a, b) { return Math.round((startOfDay(a) - startOfDay(b)) / 86400000); }
function isoDate(date) { const d = startOfDay(date); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }

// Parse a task straight from the backend into working shape, keeping real
// Date objects for start/end so the visible time window can be derived from
// actual data instead of a fixed, hardcoded range.
function parseTask(task, index) {
  const startDate = startOfDay(new Date(`${task.start_date}T00:00:00`));
  const endDate = startOfDay(new Date(`${(task.end_date || task.start_date)}T00:00:00`));
  return {
    ...task,
    id: task.id || `task-${index}`,
    title: task.title,
    startDate,
    endDate,
    status: statusKey(task.status),
    priority: priorityKey(task.priority),
    labels: task.labels || [],
    dependencies: task.dependencies || [],
    milestone: !!task.is_milestone,
    group: task.group_id || undefined,
    note: task.description || "",
    assignee: task.assignee && task.assignee !== "Unassigned" ? task.assignee : "",
    progress: task.progress || 0,
  };
}

function App() {
  const [rawTasks, setRawTasks] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState(() => new Set());
  const [filter, setFilter] = useState(null);
  const [query, setQuery] = useState("");
  const [zoom, setZoom] = useState("week");
  const [view, setView] = useState("timeline");
  const [modal, setModal] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [menu, setMenu] = useState(null);
  const [hotTask, setHotTask] = useState(null);
  const [hoverCard, setHoverCard] = useState(null);
  const [currentUser, setCurrentUser] = useState(() => { try { return localStorage.getItem("taskboard.user") || ""; } catch { return ""; } });

  const dayWidth = DAY_WIDTH[zoom];

  const gridScrollRef = useRef(null);
  const namesScrollRef = useRef(null);
  const miniTrackRef = useRef(null);
  const toastIdRef = useRef(0);
  const [miniThumb, setMiniThumb] = useState({ width: 24, left: 0 });

  const loadTasks = useCallback(() => {
    setLoading(true);
    setLoadError("");
    return taskApi.list()
      .then(({ data }) => setRawTasks(data || []))
      .catch(() => setLoadError("Could not load tasks from the backend. Is the API running?"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTasks();
      groupApi.list().then(({ data }) => setGroups(data || [])).catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
  }, [loadTasks]);

  useEffect(() => { const close = () => setMenu(null); window.addEventListener("click", close); return () => window.removeEventListener("click", close); }, []);

  // ----- Time window: derived from actual task dates + today, never hardcoded -----
  const today = useMemo(() => startOfDay(new Date()), []);
  const parsedTasks = useMemo(() => rawTasks.map(parseTask), [rawTasks]);

  const { anchor, totalDays } = useMemo(() => {
    const dates = [today];
    parsedTasks.forEach((task) => { dates.push(task.startDate); dates.push(task.endDate); });
    const min = dates.reduce((a, b) => (b < a ? b : a));
    const max = dates.reduce((a, b) => (b > a ? b : a));
    const anchorDate = addDays(min, -PAD_BEFORE_DAYS);
    const lastDate = addDays(max, PAD_AFTER_DAYS[zoom]);
    return { anchor: anchorDate, totalDays: Math.max(1, dayDiff(lastDate, anchorDate) + 1) };
  }, [parsedTasks, today, zoom]);

  const dateAt = useCallback((index) => addDays(anchor, index), [anchor]);
  const fmtDate = useCallback((index) => dateAt(index).toLocaleDateString("en-US", { month: "short", day: "numeric" }), [dateAt]);
  const todayIndex = useMemo(() => dayDiff(today, anchor), [today, anchor]);

  const tasks = useMemo(() => parsedTasks.map((task) => ({
    ...task,
    start: dayDiff(task.startDate, anchor),
    dur: Math.max(1, dayDiff(task.endDate, task.startDate) + 1),
  })), [parsedTasks, anchor]);

  const byId = useCallback((id) => tasks.find((task) => task.id === id), [tasks]);
  const groupName = useCallback((id) => groups.find((g) => g.id === id)?.name || "Ungrouped", [groups]);
  const blocked = (task) => task.dependencies.some((id) => byId(id)?.status !== "done");
  const overdue = (task) => task.start + task.dur <= todayIndex && task.status !== "done";
  const dueToday = (task) => task.start <= todayIndex && task.start + task.dur > todayIndex;
  const matchesSearch = (task) => !query || task.title.toLowerCase().includes(query.toLowerCase());
  const matches = (task) => {
    const state = !filter || (filter === "today" ? dueToday(task) : filter === "overdue" ? overdue(task) : filter === "mine" ? (currentUser && task.assignee === currentUser) : task.status === filter);
    return matchesSearch(task) && state;
  };

  const groupIds = useMemo(() => [...new Set(tasks.map((task) => task.group).filter(Boolean))], [tasks]);
  const groupProgress = (gid) => { const items = tasks.filter((task) => task.group === gid); return items.length ? Math.round(items.reduce((sum, task) => sum + task.progress, 0) / items.length) : 0; };

  const rows = useMemo(() => {
    const list = [];
    groupIds.forEach((gid) => {
      list.push({ type: "group", id: gid });
      if (!collapsedGroups.has(gid)) tasks.filter((task) => task.group === gid).forEach((task) => list.push({ type: "task", task }));
    });
    tasks.filter((task) => !task.group).forEach((task) => list.push({ type: "task", task }));
    return list;
  }, [tasks, groupIds, collapsedGroups]);

  const rowTops = useMemo(() => { let y = 0; return rows.map((row) => { const h = row.type === "group" ? GROUP_H : ROW_H; const entry = { row, y, h }; y += h; return entry; }); }, [rows]);
  const totalHeight = rowTops.length ? rowTops[rowTops.length - 1].y + rowTops[rowTops.length - 1].h : 0;
  const rowCenter = useMemo(() => { const map = new Map(); rowTops.forEach(({ row, y, h }) => { if (row.type === "task") map.set(row.task.id, y + h / 2); }); return map; }, [rowTops]);

  const notify = (message, warning = false) => { const id = ++toastIdRef.current; setToasts((current) => [...current, { id, message, warning }]); setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4200); };
  const replaceTask = (data) => setRawTasks((current) => current.map((task) => (task.id === data.id ? data : task)));
  const reportApiError = (err) => notify(err?.response?.data?.detail ? String(err.response.data.detail) : "The backend could not save that change.", true);
  const toggleGroup = (gid) => setCollapsedGroups((current) => { const next = new Set(current); next.has(gid) ? next.delete(gid) : next.add(gid); return next; });

  const changeStatus = (task, status) => {
    if (blocked(task) && status === "done") { notify(`Blocked — finish "${byId(task.dependencies.find((id) => byId(id)?.status !== "done"))?.title}" first.`, true); return; }
    const progress = status === "done" ? 100 : status === "pending" ? 0 : Math.max(task.progress, 10);
    taskApi.update(task.id, { status: backendStatus[status], progress }).then(({ data }) => {
      replaceTask(data);
      if (status === "done") notify(`"${task.title}" marked complete.`);
    }).catch(reportApiError);
  };
  const addLabel = (task) => {
    const label = window.prompt("Label name:", "");
    if (!label) return;
    taskApi.update(task.id, { labels: [...task.labels, label] }).then(({ data }) => replaceTask(data)).catch(reportApiError);
  };
  const deleteTask = (task) => taskApi.remove(task.id).then(() => { setRawTasks((current) => current.filter((item) => item.id !== task.id)); notify(`"${task.title}" deleted.`); }).catch(reportApiError);
  const duplicateTask = (task) => taskApi.create({
    title: `${task.title} copy`, description: task.note,
    start_date: isoDate(task.startDate), end_date: isoDate(task.endDate),
    assignee: task.assignee || undefined, priority: backendPriority[task.priority],
    group_id: task.group || undefined, labels: task.labels, is_milestone: task.milestone,
  }).then(({ data }) => { setRawTasks((current) => [...current, data]); notify("Task duplicated."); }).catch(reportApiError);
  const cyclePriority = (task) => { const priority = task.priority === "high" ? "low" : task.priority === "med" ? "high" : "med"; taskApi.update(task.id, { priority: backendPriority[priority] }).then(({ data }) => replaceTask(data)).catch(reportApiError); };

  const ensureGroup = async (name) => {
    if (!name) return undefined;
    const existing = groups.find((g) => g.name.toLowerCase() === name.toLowerCase());
    if (existing) return existing.id;
    const { data } = await groupApi.create({ name });
    setGroups((current) => [...current, data]);
    return data.id;
  };

  const addTask = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = form.get("title");
    if (!title) return;
    const startDate = form.get("start") || isoDate(today);
    const durationDays = Math.max(1, Number(form.get("duration")) || 1);
    const endDate = form.get("due") || isoDate(addDays(new Date(`${startDate}T00:00:00`), durationDays - 1));
    try {
      const groupId = await ensureGroup((form.get("group") || "").trim());
      const { data: created } = await taskApi.create({
        title,
        description: form.get("description") || "",
        start_date: startDate,
        end_date: endDate,
        assignee: (form.get("assignee") || "").trim() || undefined,
        priority: backendPriority[form.get("priority")] || "Medium",
        color: form.get("color") || "#6D6AF0",
        group_id: groupId,
        labels: form.getAll("labels"),
        dependencies: form.getAll("dependencies"),
        is_milestone: form.get("milestone") === "on",
      });
      setRawTasks((current) => [...current, created]);
      setModal(false);
      notify("Task created.");
    } catch (err) {
      reportApiError(err);
    }
  };

  const commitSchedule = (task, start, dur) => {
    const changed = start !== task.start || dur !== task.dur;
    if (!changed) return;
    const startDate = isoDate(dateAt(start));
    const endDate = isoDate(dateAt(start + dur - 1));
    taskApi.move(task.id, { start_date: startDate, end_date: endDate }).then(({ data }) => replaceTask(data)).catch(reportApiError);
    const dependents = tasks.filter((item) => item.dependencies.includes(task.id));
    if (dependents.length) notify(`"${task.title}" moved — ${dependents.length} dependent task${dependents.length > 1 ? "s" : ""} may be affected: ${dependents.map((item) => item.title).join(", ")}.`, true);
    const overlap = tasks.find((item) => item.id !== task.id && item.group && item.group === task.group && !(start + dur <= item.start || start >= item.start + item.dur));
    if (overlap) notify(`Scheduling conflict: overlaps with "${overlap.title}".`, true);
  };

  const highlightSet = useMemo(() => {
    if (!hotTask) return null;
    const chain = new Set([hotTask]);
    let changed = true;
    while (changed) {
      changed = false;
      tasks.forEach((task) => {
        if (chain.has(task.id)) task.dependencies.forEach((id) => { if (!chain.has(id)) { chain.add(id); changed = true; } });
        if (task.dependencies.some((id) => chain.has(id)) && !chain.has(task.id)) { chain.add(task.id); changed = true; }
      });
    }
    return chain;
  }, [hotTask, tasks]);

  const showHover = (task, event) => { setHotTask(task.id); setHoverCard({ task, x: 0, y: 0 }); moveHover(event); };
  const moveHover = (event) => { let x = event.clientX + 16, y = event.clientY + 16; if (x + 280 > window.innerWidth) x = event.clientX - 280; if (y + 260 > window.innerHeight) y = event.clientY - 250; setHoverCard((current) => (current ? { ...current, x, y } : current)); };
  const hideHover = () => { setHotTask(null); setHoverCard(null); };

  const syncMiniThumb = useCallback(() => {
    const scroller = gridScrollRef.current, track = miniTrackRef.current;
    if (!scroller || !track) return;
    const total = totalDays * dayWidth, visible = scroller.clientWidth, trackW = track.clientWidth;
    const width = Math.max(24, (visible / total) * trackW), left = (scroller.scrollLeft / total) * trackW;
    setMiniThumb({ width, left });
  }, [totalDays, dayWidth]);
  useEffect(() => { syncMiniThumb(); }, [syncMiniThumb, tasks, collapsedGroups]);
  const onGridScroll = (event) => { if (namesScrollRef.current) namesScrollRef.current.scrollTop = event.target.scrollTop; syncMiniThumb(); };
  const miniDrag = useRef(false);
  useEffect(() => {
    const move = (event) => {
      if (!miniDrag.current || !miniTrackRef.current || !gridScrollRef.current) return;
      const rect = miniTrackRef.current.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      gridScrollRef.current.scrollLeft = ratio * (totalDays * dayWidth);
    };
    const up = () => { miniDrag.current = false; };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    return () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
  }, [totalDays, dayWidth]);
  useEffect(() => {
    const onKey = (event) => {
      if (!gridScrollRef.current) return;
      if (event.key === "ArrowRight") gridScrollRef.current.scrollBy({ left: dayWidth * 3, behavior: "smooth" });
      if (event.key === "ArrowLeft") gridScrollRef.current.scrollBy({ left: -dayWidth * 3, behavior: "smooth" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dayWidth]);

  const scrolledToToday = useRef(false);
  useEffect(() => {
    if (scrolledToToday.current || !tasks.length) return;
    scrolledToToday.current = true;
    const timer = setTimeout(() => { gridScrollRef.current?.scrollTo({ left: Math.max(0, todayIndex * dayWidth - (gridScrollRef.current?.clientWidth || 0) / 2) }); syncMiniThumb(); }, 30);
    return () => clearTimeout(timer);
  }, [tasks.length, todayIndex, dayWidth, syncMiniThumb]);

  const setUser = () => {
    const name = window.prompt("Your name (used for \"My Tasks\" and as the default assignee):", currentUser);
    if (name === null) return;
    setCurrentUser(name.trim());
    try { localStorage.setItem("taskboard.user", name.trim()); } catch { /* ignore */ }
  };
  const initials = currentUser ? currentUser.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase() : "＋";
  const mineCount = currentUser ? tasks.filter((task) => task.assignee === currentUser).length : tasks.length;

  return <div className="app" style={{ "--daywidth": `${dayWidth}px` }}>
    <header className="topbar">
      <div><div className="back">← Back</div><div className="title-block"><h1>Task Board</h1><p>Each bar tracks a task from creation to completion — drag, resize, or right-click to manage it</p></div></div>
      <div className="top-actions">
        <button className="icon-btn" onClick={() => notify(loadError ? "Backend unreachable." : "No new notifications.")}>🔔</button>
        <button className="avatar" onClick={setUser} title={currentUser ? `Signed in as ${currentUser}` : "Set your name"}>{initials}</button>
        <button className="btn-new" onClick={() => setModal(true)}>＋ New Task</button>
      </div>
    </header>
    <div className="subbar">
      <label className="search">⌕<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks..." /></label>
      <button className="mytasks" onClick={() => { if (!currentUser) { setUser(); return; } setFilter((current) => (current === "mine" ? null : "mine")); }}><i /> My Tasks <b>{mineCount}</b></button>
      <span className="spacer" />
      <div className="seg">{["timeline", "board"].map((item) => <button className={view === item ? "active" : ""} key={item} onClick={() => setView(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}</div>
    </div>
    {loading && <div className="status-line">Loading tasks…</div>}
    {loadError && <div className="status-line error">{loadError} <button className="retry" onClick={loadTasks}>Retry</button></div>}
    <div className="legend">
      {[["pending", "Pending", "dash"], ["progress", "In progress", "progress"], ["overdue", "Overdue", "overdue"], ["done", "Completed", "tick"], ["today", "Due today", "today"]].map(([key, label, marker]) => <button className={`legend-item ${filter === key ? "active" : ""}`} key={key} onClick={() => setFilter(filter === key ? null : key)}><span className={`legend-${marker}`} />{label}</button>)}
      <span className="rspacer" />
      {view === "timeline" && <div className="seg">{["week", "month"].map((item) => <button className={zoom === item ? "active dark" : ""} key={item} onClick={() => setZoom(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}</div>}
    </div>

    {view === "board"
      ? <BoardView tasks={tasks.filter(matchesSearch)} filter={filter} blocked={blocked} overdue={overdue} onStatus={changeStatus} onOpenMenu={(event, task) => { event.preventDefault(); setMenu({ x: event.clientX, y: event.clientY, task }); }} groupName={groupName} />
      : <div className="board-wrap">
      <div className="names-col">
        <div className="names-head">Task</div>
        <div className="names-scroll" ref={namesScrollRef}>
          {groupIds.map((gid) => <div className="name-cell group" key={gid} onClick={() => toggleGroup(gid)}><span className={`caret ${collapsedGroups.has(gid) ? "collapsed" : ""}`}>⌄</span><strong>{groupName(gid)}</strong><span className="group-progress-mini">{groupProgress(gid)}% complete</span></div>)}
          {rows.filter((row) => row.type === "task").map(({ task }) => <TaskName key={task.id} task={task} matched={query && matchesSearch(task)} onStatus={changeStatus} onLabel={addLabel} />)}
        </div>
      </div>
      <div className="grid-scroll" ref={gridScrollRef} onScroll={onGridScroll}>
        <div className="grid-inner" style={{ width: totalDays * dayWidth }}>
          <div className="timeline-head">{Array.from({ length: totalDays }, (_, index) => <div className={`day-col-head ${[0, 6].includes(dateAt(index).getDay()) ? "weekend" : ""} ${index === todayIndex ? "is-today" : ""}`} key={index}>{index === todayIndex && <b className="today-pill">Today</b>}{dateAt(index).getDate()}{(index === 0 || dateAt(index).getDate() === 1) && <b className="month-label">{dateAt(index).toLocaleDateString("en-US", { month: "short", year: "numeric" })}</b>}</div>)}</div>
          <div className="rows" style={{ height: totalHeight }}>
            {Array.from({ length: totalDays }, (_, index) => <div key={index} className={`day-col-bg ${[0, 6].includes(dateAt(index).getDay()) ? "weekend" : ""}`} style={{ left: index * dayWidth, width: dayWidth, height: totalHeight }} />)}
            <div className="today-line" style={{ left: todayIndex * dayWidth + dayWidth / 2, height: totalHeight }} />
            {rowTops.map(({ row, h }) => row.type === "group" ? <div className="row group-row" key={`group-${row.id}`} style={{ height: h }} onClick={() => toggleGroup(row.id)} /> : <TimelineBar key={row.task.id} task={row.task} dayWidth={dayWidth} rowHeight={h} visible={matches(row.task)} blocked={blocked(row.task)} overdue={overdue(row.task)} fmtDate={fmtDate} chainHighlighted={!!highlightSet && highlightSet.has(row.task.id)} onHover={(event) => showHover(row.task, event)} onMoveHover={moveHover} onLeaveHover={hideHover} onContext={(event) => { event.preventDefault(); event.stopPropagation(); setMenu({ x: event.clientX, y: event.clientY, task: row.task }); }} onCommit={(start, dur) => commitSchedule(row.task, start, dur)} />)}
            <DependencyLayer rows={rows} tasks={tasks} dayWidth={dayWidth} rowCenter={rowCenter} highlightSet={highlightSet} height={totalHeight} />
          </div>
        </div>
      </div>
    </div>}

    {view === "timeline" && <div className="mini-overview"><div className="mini-track" ref={miniTrackRef}><div className="mini-thumb" style={{ width: miniThumb.width, left: miniThumb.left }} onMouseDown={(event) => { event.preventDefault(); miniDrag.current = true; }} /></div></div>}
    <div className="toast-stack">{toasts.map((toast) => <div className={`toast ${toast.warning ? "warn" : ""}`} key={toast.id}>{toast.warning ? "⚠" : "✓"}<span>{toast.message}</span></div>)}</div>
    {hoverCard && <HoverCard {...hoverCard} byId={byId} blocked={blocked(hoverCard.task)} overdue={overdue(hoverCard.task)} fmtDate={fmtDate} todayIndex={todayIndex} />}
    {menu && <div className="ctx-menu show" style={{ left: menu.x, top: menu.y }} onClick={(event) => event.stopPropagation()}>
      <button onClick={() => { setMenu(null); notify("Open the task row's pills or right-click actions to edit fields directly."); }}>✎ Edit task</button>
      <button onClick={() => { duplicateTask(menu.task); setMenu(null); }}>▧ Duplicate</button>
      <button onClick={() => { changeStatus(menu.task, "done"); setMenu(null); }}>✓ Mark complete</button>
      <button onClick={() => { addLabel(menu.task); setMenu(null); }}>▱ Add label</button>
      <button onClick={() => { cyclePriority(menu.task); setMenu(null); notify("Priority changed."); }}>↟ Change priority</button>
      <hr />
      <button className="danger" onClick={() => { deleteTask(menu.task); setMenu(null); }}>⌫ Delete task</button>
    </div>}
    {modal && <TaskModal tasks={tasks} groups={groups} currentUser={currentUser} onClose={() => setModal(false)} onSubmit={addTask} />}
  </div>;
}

function TaskName({ task, matched, onStatus, onLabel }) {
  return <div className="name-cell">
    <div className={`task-title ${task.status === "done" ? "done" : ""} ${matched ? "match" : ""}`}>{task.title}</div>
    <div className="task-by">👤 {task.assignee ? `Assigned to ${task.assignee}` : "Unassigned"}</div>
    <div className="pill-row">{[["pending", "Pending"], ["progress", "In Progress"], ["done", "Completed"]].map(([status, label]) => <button key={status} className={`pill ${task.status === status ? `active-${status}` : ""} ${task.status === "blocked" && status === "done" ? "locked" : ""}`} onClick={() => onStatus(task, status)}>{label}</button>)}</div>
    <div className="label-row">{task.labels.map((label) => <span className="label-chip" key={label}>{label}</span>)}<button className="add-label" onClick={() => onLabel(task)}>+ label</button></div>
  </div>;
}

function TimelineBar({ task, dayWidth, rowHeight, visible, blocked, overdue, chainHighlighted, onHover, onMoveHover, onLeaveHover, onContext, onCommit, fmtDate }) {
  const [drag, setDrag] = useState(null);
  const [preview, setPreview] = useState(null);
  const rafRef = useRef(null);
  const begin = (event, role) => { event.preventDefault(); onLeaveHover(); setDrag({ x: event.clientX, role, start: task.start, dur: task.dur }); };
  useEffect(() => {
    if (!drag) return undefined;
    const move = (event) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const delta = Math.round((event.clientX - drag.x) / dayWidth);
        const start = drag.role === "left" ? Math.min(drag.start + drag.dur - 1, drag.start + delta) : drag.role === "move" ? drag.start + delta : drag.start;
        const dur = drag.role === "left" ? drag.dur - (start - drag.start) : drag.role === "right" ? Math.max(1, drag.dur + delta) : drag.dur;
        setPreview({ start, dur });
      });
    };
    const up = () => { setDrag(null); setPreview((current) => { if (current) onCommit(current.start, current.dur); return null; }); };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up, { once: true });
    return () => { window.removeEventListener("mousemove", move); if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [drag, dayWidth, onCommit]);

  const start = preview?.start ?? task.start;
  const dur = preview?.dur ?? task.dur;
  const topOffset = rowHeight / 2 - 13;
  const highlighted = chainHighlighted;

  if (task.milestone) return <div className="row timeline-row" style={{ height: rowHeight }}><div className={`milestone ${visible ? "" : "dim"} ${highlighted ? "dep-highlight" : ""}`} style={{ left: start * dayWidth + dayWidth / 2, top: topOffset - 2 }} onMouseEnter={onHover} onMouseMove={onMoveHover} onMouseLeave={onLeaveHover} onContextMenu={onContext}><span className="milestone-label">{task.title}</span></div></div>;

  return <div className="row timeline-row" style={{ height: rowHeight }}>
    <div className={`bar ${visible ? "" : "dim"} ${highlighted ? "dep-highlight" : ""} ${drag ? "dragging" : ""}`} style={{ left: start * dayWidth, width: Math.max(18, dur * dayWidth - 6), top: topOffset }} onMouseEnter={onHover} onMouseMove={onMoveHover} onMouseLeave={onLeaveHover} onContextMenu={onContext} onMouseDown={(event) => begin(event, event.target.dataset.role || "move")}>
      <span className={`pr-strip ${task.priority}`} />
      <span className="bar-fill-track"><span className={`bar-fill ${task.status}`} style={{ width: `${task.progress}%` }} /></span>
      <span className="bar-content">
        <span className={`status-dot ${blocked ? "blocked" : task.status}`}>{blocked ? STATUS_ICON.blocked : STATUS_ICON[task.status]}</span>
        {dur * dayWidth > 130 && <span className="bar-label">{task.title}</span>}
        {overdue && <span className="overdue-flag">⚠</span>}
      </span>
      {dur * dayWidth <= 130 && <span className={`bar-datelabel ${task.status}`}>{fmtDate(start + dur)}</span>}
      <span className="resize-handle left" data-role="left" />
      <span className="resize-handle right" data-role="right" />
      {blocked && task.status !== "done" && <span className="lock-badge">🔒</span>}
    </div>
  </div>;
}

function DependencyLayer({ rows, tasks, dayWidth, rowCenter, highlightSet, height }) {
  const visible = new Set(rows.filter((row) => row.task).map((row) => row.task.id));
  const paths = tasks.flatMap((task) => task.dependencies.map((dependency) => ({ from: tasks.find((item) => item.id === dependency), to: task }))).filter(({ from, to }) => from && to && visible.has(from.id) && visible.has(to.id));
  return <svg className="dependency-layer" width="100%" height={height} aria-hidden="true"><defs><marker id="dependency-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#334155" /></marker></defs>{paths.map(({ from, to }) => { const y1 = rowCenter.get(from.id), y2 = rowCenter.get(to.id); if (y1 === undefined || y2 === undefined) return null; const x1 = (from.start + from.dur) * dayWidth - 3; const x2 = to.start * dayWidth; const mid = x1 + Math.max(24, (x2 - x1) / 2); const hot = highlightSet && highlightSet.has(from.id) && highlightSet.has(to.id); return <path key={`${from.id}-${to.id}`} className={`dep-path ${hot ? "hot" : ""} ${to.status === "blocked" ? "blocked-path" : ""}`} d={`M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2 - 6} ${y2}`} markerEnd="url(#dependency-arrow)" />; })}</svg>;
}

function HoverCard({ task, x, y, byId, blocked, overdue, fmtDate, todayIndex }) {
  const remaining = task.start + task.dur - todayIndex;
  const statusLabel = blocked ? "blocked" : task.status;
  return <div className="hover-card show" style={{ left: x, top: y }}>
    <div className="hc-title"><span className={`status-dot ${statusLabel}`} style={{ width: 16, height: 16 }}>{blocked ? STATUS_ICON.blocked : STATUS_ICON[task.status]}</span>{task.title}</div>
    <div className="hc-row"><span>Assigned to</span><b>{task.assignee || "Unassigned"}</b></div>
    <div className="hc-row"><span>Due date</span><b>{fmtDate(task.start + task.dur)}</b></div>
    <div className="hc-row"><span>Status</span><b style={{ textTransform: "capitalize" }}>{statusLabel}{overdue ? " · Overdue" : ""}</b></div>
    <div className="hc-row"><span>{remaining >= 0 ? "Days remaining" : "Days overdue"}</span><b>{Math.abs(remaining)}</b></div>
    {task.labels.length > 0 && <div className="hc-labels">{task.labels.map((label) => <span className="label-chip" key={label}>{label}</span>)}</div>}
    <div className="hc-progress-track"><div className="hc-progress-fill" style={{ width: `${task.progress}%` }} /></div>
    <div className="hc-row"><span>Progress</span><b>{task.progress}%</b></div>
    {task.dependencies.length > 0 && <div className="hc-row"><span>Depends on</span><b>{task.dependencies.map((id) => byId(id)?.title || id).join(", ")}</b></div>}
    {task.note && <div className="hc-note">{task.note}</div>}
  </div>;
}

function BoardView({ tasks, filter, blocked, overdue, onStatus, onOpenMenu, groupName }) {
  const columns = [["pending", "Pending"], ["progress", "In Progress"], ["blocked", "Blocked"], ["done", "Completed"]];
  const inColumn = (status) => tasks.filter((task) => (blocked(task) && task.status !== "done" ? "blocked" : task.status) === status)
    .filter(() => !filter || filter === "mine" || filter === "today" || filter === "overdue" || filter === status || filter === "blocked");
  return <div className="board-columns">
    {columns.map(([status, label]) => <div className="board-col" key={status}>
      <div className="board-col-head"><span className={`status-dot ${status}`}>{STATUS_ICON[status]}</span>{label}<span className="board-col-count">{inColumn(status).length}</span></div>
      <div className="board-col-body">
        {inColumn(status).map((task) => <div className={`board-card ${overdue(task) ? "overdue" : ""}`} key={task.id} onContextMenu={(event) => onOpenMenu(event, task)}>
          <div className={`pr-strip ${task.priority}`} />
          <div className="board-card-body">
            <div className="board-card-title">{task.title}</div>
            <div className="board-card-meta">{task.group ? groupName(task.group) : "Ungrouped"} · {task.assignee || "Unassigned"}</div>
            <div className="hc-progress-track"><div className="hc-progress-fill" style={{ width: `${task.progress}%` }} /></div>
            <div className="board-card-labels">{task.labels.map((l) => <span className="label-chip" key={l}>{l}</span>)}</div>
            <div className="pill-row">{[["pending", "Pending"], ["progress", "In Progress"], ["done", "Completed"]].filter(([s]) => s !== status || status === "blocked").map(([s, l]) => <button key={s} className={`pill ${status === "blocked" && s === "done" ? "locked" : ""}`} onClick={() => onStatus(task, s)}>{l}</button>)}</div>
          </div>
        </div>)}
        {inColumn(status).length === 0 && <div className="board-col-empty">No tasks</div>}
      </div>
    </div>)}
  </div>;
}

function TaskModal({ tasks, groups, currentUser, onClose, onSubmit }) {
  const [priority, setPriority] = useState("med");
  const [color, setColor] = useState("#6D6AF0");
  const [dependencies, setDependencies] = useState([]);
  const [labels, setLabels] = useState([]);
  const [customLabel, setCustomLabel] = useState("");
  const colors = ["#6D6AF0", "#F5A524", "#22C55E", "#F5455C", "#D06CE8"];
  const toggle = (items, value, setter) => setter(items.includes(value) ? items.filter((item) => item !== value) : [...items, value]);
  const addCustomLabel = () => {
    const value = customLabel.trim();
    if (value && !labels.includes(value)) setLabels((current) => [...current, value]);
    setCustomLabel("");
  };

  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <form className="modal" onSubmit={onSubmit}>
      <div className="modal-head"><h2>Create New Task</h2><button type="button" className="modal-close" onClick={onClose}>×</button></div>
      <div className="field"><label>Task Title</label><input name="title" placeholder="What needs to be done?" required /></div>
      <div className="field"><label>Description</label><textarea name="description" placeholder="Optional details..." /></div>
      <div className="field-row">
        <div className="field"><label>Start Date</label><input name="start" type="date" /></div>
        <div className="field"><label>Due Date</label><input name="due" type="date" /></div>
      </div>
      <div className="field-row">
        <div className="field"><label>Estimated Duration</label><input name="duration" type="number" min="1" defaultValue="3" placeholder="e.g. 3 days" /></div>
        <div className="field"><label>Assigned By</label><input name="assignee" placeholder="Who's doing this?" defaultValue={currentUser} /></div>
      </div>
      <div className="field"><label>Group</label><input name="group" list="group-options" placeholder="Optional — type new or pick existing" /><datalist id="group-options">{groups.map((g) => <option key={g.id} value={g.name} />)}</datalist></div>
      <div className="field"><label>Priority</label><div className="seg-choice">{[["high", "High"], ["med", "Medium"], ["low", "Low"]].map(([value, label]) => <button type="button" key={value} className={`priority-choice ${value} ${priority === value ? "active" : ""}`} onClick={() => setPriority(value)}>{label}</button>)}<input type="hidden" name="priority" value={priority} /></div></div>
      <div className="field"><label>Depends On</label><div className="chip-select">{tasks.length === 0 && <span className="hc-note" style={{ margin: 0 }}>No existing tasks yet.</span>}{tasks.map((task) => <button type="button" className={`dchip ${dependencies.includes(task.id) ? "active" : ""}`} key={task.id} onClick={() => toggle(dependencies, task.id, setDependencies)}>{task.title}</button>)}{dependencies.map((id) => <input type="hidden" name="dependencies" value={id} key={`dep-${id}`} />)}</div></div>
      <div className="field"><label>Labels</label><div className="chip-select"><button type="button" className="dchip" onClick={addCustomLabel}>+ label</button>{["Learning", "Priority", "Tracking"].map((label) => <button type="button" className={`dchip ${labels.includes(label) ? "active" : ""}`} key={label} onClick={() => toggle(labels, label, setLabels)}>{label}</button>)}<input className="chip-input" value={customLabel} onChange={(event) => setCustomLabel(event.target.value)} onKeyDown={(event) => event.key === "Enter" && (event.preventDefault(), addCustomLabel())} placeholder="Custom label" />{labels.map((label) => <input type="hidden" name="labels" value={label} key={`label-${label}`} />)}</div></div>
      <div className="field"><label>Color Tag</label><div className="color-row">{colors.map((item) => <button type="button" aria-label={`Use ${item} color`} className={`swatch ${color === item ? "active" : ""}`} style={{ background: item }} key={item} onClick={() => setColor(item)} />)}<input type="hidden" name="color" value={color} /></div></div>
      <div className="field"><label><input type="checkbox" name="milestone" /> Mark as milestone</label></div>
      <div className="modal-actions"><button type="button" className="btn-cancel" onClick={onClose}>Cancel</button><button className="btn-add">Add Task</button></div>
    </form>
  </div>;
}

export default App;
