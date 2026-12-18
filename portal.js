/* UE Demo School — school portal (front-end demo)
   Everything runs in the browser. Data lives in localStorage and is shared
   live between tabs of the same browser, so a teacher's action in one tab
   shows up on the parent dashboard in another. No backend. */
(() => {
"use strict";

/* ================= Helpers ================= */
const DB_KEY = "ueds-portal-v1", SITE_KEY = "ue-demo-school-v3", SESSION_KEY = "ueds-session", LEADER_KEY = "ueds-leader", ACTIVE_KEY = "ueds-active";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const inr = n => "₹" + Math.round(n).toLocaleString("en-IN");
const clone = o => JSON.parse(JSON.stringify(o));
const pad = n => String(n).padStart(2, "0");
const hm = min => { if (min == null) return "—"; const t = Math.floor(min), h = Math.floor(t / 60) % 24, m = t % 60; return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "am" : "pm"}`; };
const toMin = s => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const fromMin = m => `${pad(Math.floor(m / 60))}:${pad(Math.floor(m % 60))}`;
function hash(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
const rnd = seed => (hash(seed) % 10000) / 10000;
const rint = (seed, a, b) => a + Math.floor(rnd(seed) * (b - a + 1));
const initials = n => n.replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/i, "").split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase();
const AV_COLORS = ["#1f3d7a", "#2f6b5a", "#7a4a2f", "#5a3f7a", "#2f5f7a", "#7a2f45", "#566b2f", "#7a612f"];
const avColor = id => AV_COLORS[hash(id) % AV_COLORS.length];
const todayLabel = () => new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
function haversine(a, b) {
  const R = 6371000, r = x => x * Math.PI / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function bearing(a, b) {
  const r = x => x * Math.PI / 180, y = Math.sin(r(b.lng - a.lng)) * Math.cos(r(b.lat));
  const x = Math.cos(r(a.lat)) * Math.sin(r(b.lat)) - Math.sin(r(a.lat)) * Math.cos(r(b.lat)) * Math.cos(r(b.lng - a.lng));
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
function offsetLL(p, km, deg) {
  const b = deg * Math.PI / 180;
  return { lat: p.lat + (km / 111.32) * Math.cos(b), lng: p.lng + (km / (111.32 * Math.cos(p.lat * Math.PI / 180))) * Math.sin(b) };
}
const fmtDist = m => m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`;

/* ================= Seed data ================= */
function readSite() {
  try { const s = JSON.parse(localStorage.getItem(SITE_KEY) || "null"); if (s && s.location) return { name: s.school?.name || "UE Demo School", lat: +s.location.lat, lng: +s.location.lng, address: s.location.address || "" }; } catch (e) { }
  return { name: "UE Demo School", lat: 20.3533, lng: 85.8193, address: "Plot 14, Patia Main Road\nBhubaneswar, Odisha 751024" };
}
const BELL = [
  { id: "prayer", label: "Prayer assembly", kind: "prayer", start: 480, end: 500 },
  { id: "p1", label: "Period 1", kind: "period", start: 530, end: 575 },
  { id: "p2", label: "Period 2", kind: "period", start: 575, end: 620 },
  { id: "p3", label: "Period 3", kind: "period", start: 620, end: 665 },
  { id: "tiffin", label: "Tiffin break", kind: "break", start: 665, end: 695 },
  { id: "p4", label: "Period 4", kind: "period", start: 695, end: 740 },
  { id: "p5", label: "Period 5", kind: "period", start: 740, end: 785 },
  { id: "p6", label: "Period 6", kind: "period", start: 785, end: 830 },
  { id: "dismissal", label: "School over", kind: "dismissal", start: 830, end: 840 }
];
function seed() {
  const site = readSite();
  const staff = [
    ["s1", "Dr. Meera Iyer", "Leadership", "Principal", "", 85000, 455, "2012-06-01"],
    ["t1", "Anita Mohanty", "Academics", "Class Teacher", "Mathematics", 42000, 459, "2016-04-11"],
    ["t2", "Rakesh Panda", "Academics", "Class Teacher", "Science", 41000, 461, "2017-07-03"],
    ["t3", "Sunita Das", "Academics", "Vice Principal", "English", 56000, 453, "2013-06-15"],
    ["t4", "Imran Khan", "Academics", "Academic Coordinator", "Social Studies", 45000, 464, "2018-01-08"],
    ["t5", "Priya Nair", "Academics", "Teacher", "Odia", 36000, 472, "2020-06-22"],
    ["t6", "Debasish Sahu", "Academics", "Teacher", "Computer Science", 38000, 467, "2019-04-01"],
    ["t7", "Kavita Rao", "Academics", "Sports In-charge", "Physical Education", 37000, 458, "2018-11-19"],
    ["t8", "Farhan Ali", "Academics", "Teacher", "Art", 34000, null, "2021-07-12"],
    ["h1", "Neha Patnaik", "Administration", "HR Manager", "", 48000, 466, "2015-03-02"],
    ["a1", "Suresh Behera", "Accounts", "Accountant", "", 32000, 469, "2014-08-18"],
    ["d1", "Ramesh Naik", "Transport", "Driver", "", 22000, 444, "2016-02-01"],
    ["c1", "Bikash Jena", "Transport", "Conductor", "", 16000, 446, "2019-09-09"],
    ["d2", "Manoj Sethi", "Transport", "Driver", "", 22000, 440, "2017-05-05"],
    ["c2", "Santosh Rout", "Transport", "Conductor", "", 16000, 442, "2020-01-13"]
  ].map(([id, name, dept, designation, subject, basic, arrive, joined]) => ({
    id, name, dept, designation, subject, basic, arrive, joined,
    phone: "+91 98" + String(hash(id) % 100000000).padStart(8, "0").replace(/(\d{3})(\d{5})/, "$1 $2"),
    email: name.toLowerCase().replace(/^dr\.\s*/, "").replace(/[^a-z ]/g, "").trim().split(" ")[0] + "@uedemoschool.in",
    kind: dept === "Transport" ? "transport" : dept === "Academics" ? "teacher" : id === "s1" ? "leadership" : "office"
  }));
  const classes = [
    { id: "c6A", name: "Class 6 A", room: "Room 104", classTeacher: "t1" },
    { id: "c7B", name: "Class 7 B", room: "Room 112", classTeacher: "t2" },
    { id: "c8A", name: "Class 8 A", room: "Room 201", classTeacher: "t3" }
  ];
  const S = { M: "Mathematics", Sc: "Science", E: "English", SS: "Social Studies", O: "Odia", PE: "Physical Education", C: "Computer Science", A: "Art" };
  const timetable = {
    c6A: [["M", "t1"], ["Sc", "t2"], ["E", "t3"], ["SS", "t4"], ["O", "t5"], ["PE", "t7"]],
    c7B: [["Sc", "t2"], ["M", "t1"], ["SS", "t4"], ["E", "t3"], ["C", "t6"], ["O", "t5"]],
    c8A: [["E", "t3"], ["SS", "t4"], ["M", "t1"], ["Sc", "t2"], ["PE", "t7"], ["A", "t8"]]
  };
  for (const k in timetable) timetable[k] = timetable[k].map(([s, t]) => ({ subject: S[s], teacher: t }));
  const buses = [
    { id: "b1", name: "Bus 1", reg: "OD 02 AB 1234", driver: "d1", conductor: "c1", bearing: 40, stops: [["Lake View Colony", 1.8], ["Station Square", 3.4], ["Temple Road", 5.1], ["Sunrise Enclave", 6.9]] },
    { id: "b2", name: "Bus 2", reg: "OD 02 CD 5678", driver: "d2", conductor: "c2", bearing: 215, stops: [["Green Park", 1.5], ["Old Town", 3.0], ["River Side", 4.6], ["Airport Road", 6.2]] }
  ].map(b => ({ ...b, stops: b.stops.map(([name, km]) => ({ name, km })) }));
  const roll = {
    c6A: [["Aarav Mishra", "m", "b1", 1], ["Ishita Sahoo", "f", "b1", 0], ["Rohan Das", "m", "b2", 1], ["Ananya Patra", "f", "b2", 2], ["Kabir Singh", "m", null], ["Sneha Nayak", "f", "b1", 3], ["Arjun Mohapatra", "m", "b2", 0], ["Pooja Behera", "f", null]],
    c7B: [["Vivaan Verma", "m", "b2", 3], ["Riya Jena", "f", "b1", 2], ["Aditya Swain", "m", "b1", 0], ["Kavya Pradhan", "f", "b2", 1], ["Sai Kumar", "m", null], ["Tanvi Rath", "f", "b2", 2], ["Nikhil Barik", "m", "b1", 3], ["Aisha Khan", "f", null]],
    c8A: [["Diya Mishra", "f", "b1", 1], ["Krish Panda", "m", "b2", 0], ["Neha Sethy", "f", "b1", 2], ["Om Prakash", "m", null], ["Shreya Dash", "f", "b2", 3], ["Yash Agarwal", "m", "b1", 0], ["Lipsa Rout", "f", "b2", 1], ["Dev Mallick", "m", null]]
  };
  const REMARKS = ["Participates well in class discussions and completes homework on time.", "Strong in problem solving. Needs to read more outside class.", "Neat and careful work. Encourage more questions in class.", "Good progress this term, especially in written work.", "Confident speaker. Should revise regularly before tests."];
  const students = [];
  for (const c of classes) roll[c.id].forEach(([name, g, bus, stop], i) => {
    const id = `${c.id}-${i + 1}`;
    const marks = {};
    timetable[c.id].forEach(p => { const b = rint(id + p.subject, 62, 96); marks[p.subject] = { prev: Math.max(40, b - rint(id + p.subject + "d", -6, 10)), now: b }; });
    students.push({ id, name, gender: g, cls: c.id, roll: i + 1, bus, stop: bus ? stop : null, attendancePct: rint(id + "att", 86, 99), marks, remark: REMARKS[hash(id) % REMARKS.length] });
  });
  const parents = [
    { id: "p1", name: "Sangeeta Mishra", phone: "+91 98610 22110", kids: ["c6A-1", "c8A-1"] },
    { id: "p2", name: "Rahul Verma", phone: "+91 98610 22111", kids: ["c7B-1"] },
    { id: "p3", name: "Fatima Khan", phone: "+91 98610 22112", kids: ["c7B-8"] }
  ];
  const invoices = [];
  students.forEach(s => {
    invoices.push({ id: "INV-" + s.id + "-T2", sid: s.id, title: "Term 2 tuition fee", amount: 18500, due: "2026-10-10", paidAt: "2026-10-05", method: "UPI", receipt: "RC" + (100200 + hash(s.id) % 800) });
    invoices.push({ id: "INV-" + s.id + "-AC", sid: s.id, title: "Annual activity fee", amount: 6000, due: "2026-06-15", paidAt: "2026-06-12", method: "Net banking", receipt: "RC" + (100000 + hash(s.id + "a") % 200) });
    const paidT3 = rnd(s.id + "t3") < .45 && !["c6A-1", "c8A-1", "c7B-1"].includes(s.id);
    invoices.push({ id: "INV-" + s.id + "-T3", sid: s.id, title: "Term 3 tuition fee", amount: 18500, due: "2027-01-10", paidAt: paidT3 ? "2026-12-0" + rint(s.id, 1, 9) : null, method: paidT3 ? "UPI" : null, receipt: paidT3 ? "RC" + (101000 + hash(s.id + "t3") % 900) : null });
    if (s.bus) invoices.push({ id: "INV-" + s.id + "-TR", sid: s.id, title: "Transport fee, Oct to Dec", amount: 4200, due: "2026-12-31", paidAt: null, method: null, receipt: null });
  });
  return {
    v: 1, rev: 0,
    school: { name: site.name, lat: site.lat, lng: site.lng, address: site.address, radius: 200 },
    settings: { transitionMin: 30, checkinWindow: 15, reportBy: 470, autoSim: true },
    clock: { base: Date.now(), sim: 450, speed: 1, paused: false },
    designations: [
      { name: "Principal", access: "full" }, { name: "Vice Principal", access: "admin" }, { name: "Academic Coordinator", access: "staff" },
      { name: "Exam Coordinator", access: "staff" }, { name: "Sports In-charge", access: "staff" }, { name: "Transport In-charge", access: "staff" },
      { name: "Class Teacher", access: "staff" }, { name: "Teacher", access: "staff" }, { name: "HR Manager", access: "hr" },
      { name: "Accountant", access: "staff" }, { name: "Driver", access: "transport" }, { name: "Conductor", access: "transport" }
    ],
    staff, classes, timetable, students, parents, buses, bell: clone(BELL), invoices,
    leaves: [
      { id: "L1", staff: "t5", type: "Casual leave", from: "2026-12-22", to: "2026-12-23", days: 2, reason: "Family function", status: "pending" },
      { id: "L2", staff: "c2", type: "Sick leave", from: "2026-12-15", to: "2026-12-15", days: 1, reason: "Fever", status: "approved" },
      { id: "L3", staff: "t6", type: "Earned leave", from: "2027-01-05", to: "2027-01-07", days: 3, reason: "Travel", status: "pending" }
    ],
    payroll: { month: "December 2026", processedAt: null },
    day: freshDay("t1")
  };
}
function freshDay(incharge) { return { prayer: { incharge: incharge || "t1", startedAt: null, endedAt: null }, staffAtt: {}, periods: {}, bus: {}, bells: {}, feed: [], seq: 0 }; }

/* ================= Store (shared between tabs) ================= */
let DB = null;
const bc = "BroadcastChannel" in window ? new BroadcastChannel("ueds-portal") : null;
function load() { try { const d = JSON.parse(localStorage.getItem(DB_KEY) || "null"); if (d && d.v === 1) return d; } catch (e) { } return null; }
function persist() { try { localStorage.setItem(DB_KEY, JSON.stringify(DB)); } catch (e) { toast("Browser storage is full. Use Reset demo in the demo bar."); } }
function commit(fn, opts = {}) {
  DB = load() || DB;
  const r = fn(DB);
  DB.rev++;
  persist();
  if (bc) bc.postMessage({ rev: DB.rev });
  if (!opts.quiet) render();
  return r;
}
function syncFromOthers() {
  const d = load(); if (!d || d.rev === DB.rev) return;
  DB = d;
  softRender();
}
let pendingRender = false;
if (bc) bc.onmessage = () => syncFromOthers();
window.addEventListener("storage", e => { if (e.key === DB_KEY) syncFromOthers(); });

/* ================= Demo clock ================= */
function now() { const c = DB.clock; return c.paused ? c.sim : c.sim + (Date.now() - c.base) / 60000 * c.speed; }
function setClock(min, patch = {}) { commit(d => { d.clock = Object.assign({}, d.clock, { base: Date.now(), sim: min }, patch); }); }

/* ================= Derived logic ================= */
const staffById = id => DB.staff.find(s => s.id === id);
const studentById = id => DB.students.find(s => s.id === id);
const classById = id => DB.classes.find(c => c.id === id);
const busById = id => DB.buses.find(b => b.id === id);
const nm = id => staffById(id)?.name || "—";
const bellById = id => DB.bell.find(b => b.id === id);
const periodsOnly = () => DB.bell.filter(b => b.kind === "period");
const pIndex = pid => periodsOnly().findIndex(p => p.id === pid);
const slotAt = t => DB.bell.find(b => t >= b.start && t < b.end) || null;
const present = id => !!DB.day.staffAtt[id];
const accessOf = st => (DB.designations.find(x => x.name === st.designation) || {}).access || "staff";
const pkey = (cls, pid) => `${cls}:${pid}`;
const SPEED = 20, DWELL = 1;
function stopEta(bus, trip, k) { return trip.startedAt + bus.stops[k].km / SPEED * 60 + k * DWELL; }
function busPos(bus, trip, t) {
  if (!trip || trip.startedAt == null) return { km: 0, state: "school" };
  const e = t - trip.startedAt; let prev = 0, tc = 0;
  for (let k = 0; k < bus.stops.length; k++) {
    const st = bus.stops[k], travel = (st.km - prev) / SPEED * 60;
    if (e < tc + travel) return { km: prev + Math.max(0, e - tc) / travel * (st.km - prev), state: "moving", next: k };
    tc += travel;
    if (e < tc + DWELL) return { km: st.km, state: "stop", at: k, next: k };
    tc += DWELL; prev = st.km;
  }
  return { km: prev, state: "done" };
}
function busLL(bus, km) { return offsetLL(DB.school, km, bus.bearing); }
function teacherSchedule(tid) {
  const out = [];
  periodsOnly().forEach((p, i) => DB.classes.forEach(c => {
    const tt = DB.timetable[c.id][i], rec = DB.day.periods[pkey(c.id, p.id)];
    if (tt.teacher === tid && !(rec && rec.substitute && rec.teacher !== tid)) out.push({ p, i, c, tt, rec, sub: false });
    else if (rec && rec.substitute && rec.teacher === tid) out.push({ p, i, c, tt, rec, sub: true });
  }));
  return out.sort((a, b) => a.p.start - b.p.start);
}
function studentStatus(s, t) {
  const bus = s.bus ? busById(s.bus) : null, trip = bus ? DB.day.bus[bus.id] : null;
  const P = DB.day.prayer, T = DB.settings.transitionMin, slot = slotAt(t);
  const dismissal = bellById("dismissal").start, firstP = periodsOnly()[0].start;
  const cls = classById(s.cls);
  if (trip && trip.dropped && trip.dropped[s.id] != null) {
    const st = bus.stops[s.stop];
    return { pose: "home", tone: "ok", title: "Reached the home stop", sub: `Dropped at ${st.name} at ${hm(trip.dropped[s.id])}, confirmed by the conductor`, where: st.name };
  }
  if (trip && trip.boarded && trip.boarded[s.id] != null) {
    const st = bus.stops[s.stop];
    if (trip.startedAt == null) return { pose: "bus", tone: "info", title: `On ${bus.name}`, sub: `Boarded at ${hm(trip.boarded[s.id])}. The bus is about to leave school`, where: "School gate" };
    const eta = stopEta(bus, trip, s.stop);
    if (t < eta) { const m = Math.max(1, Math.ceil(eta - t)); return { pose: "bus", tone: "info", title: "On the way home", sub: `${bus.name} reaches ${st.name} in ${m} min, around ${hm(eta)}`, where: "On the bus", eta }; }
    return { pose: "bus", tone: "warn", title: `Bus reached ${st.name}`, sub: `Reached at ${hm(eta)}. Waiting for the conductor to confirm the drop`, where: st.name };
  }
  if (t >= dismissal) return bus ? { pose: "wait", tone: "info", title: "School is over", sub: `Waiting to board ${bus.name} at the school gate`, where: "School gate" } : { pose: "wait", tone: "info", title: "School is over", sub: "Ready for pickup at the main gate", where: "Main gate" };
  if (P.startedAt != null && P.endedAt == null && t < firstP) return { pose: "pray", tone: "brand", title: "Praying at the morning assembly", sub: `Prayer started at ${hm(P.startedAt)}, led by ${nm(P.incharge)}`, where: "Assembly ground" };
  if (P.endedAt != null && t < P.endedAt + T && t < firstP) { const m = Math.max(1, Math.ceil(Math.min(P.endedAt + T, firstP) - t)); return { pose: "walk", tone: "info", title: "Going to class", sub: `Prayer is over. Students have ${m} min to reach ${cls.room}`, where: "Corridor" }; }
  if (slot && slot.kind === "break") return { pose: "eat", tone: "brand", title: "Tiffin break", sub: `Lunch with classmates until ${hm(slot.end)}`, where: "Dining hall" };
  if (slot && slot.kind === "period") {
    const i = pIndex(slot.id), tt = DB.timetable[s.cls][i], rec = DB.day.periods[pkey(s.cls, slot.id)];
    const tn = rec && rec.teacher ? nm(rec.teacher) : nm(tt.teacher);
    if (rec && rec.att && rec.att[s.id] === "A") return { pose: "absent", tone: "bad", title: `Marked absent in ${tt.subject}`, sub: `${slot.label}, marked by ${nm(rec.by)} at ${hm(rec.markedAt)}. Please contact the class teacher`, where: cls.room };
    if (rec && rec.att && rec.att[s.id] === "P") return { pose: "read", tone: "ok", title: `In class: ${tt.subject}`, sub: `${slot.label} with ${tn}${rec.substitute ? " (substitute)" : ""}. Present, marked at ${hm(rec.markedAt)}`, where: cls.room };
    if (rec && rec.checkIn != null) return { pose: "read", tone: "info", title: `In class: ${tt.subject}`, sub: `${tn} is in class. Attendance not marked yet`, where: cls.room };
    return { pose: "wait", tone: "warn", title: `${slot.label}: ${tt.subject}`, sub: `In ${cls.room}, waiting for ${tn} to arrive`, where: cls.room };
  }
  if (slot && slot.kind === "prayer") return { pose: "wait", tone: "info", title: "At the morning assembly", sub: `Prayer starts soon, led by ${nm(P.incharge)}`, where: "Assembly ground" };
  if (t < bellById("prayer").start) return { pose: "walk", tone: "info", title: t < 460 ? "On the way to school" : "Arrived at school", sub: `Morning assembly starts at ${hm(bellById("prayer").start)}`, where: t < 460 ? "On the way" : "Campus" };
  return { pose: "walk", tone: "info", title: "Going to class", sub: `${periodsOnly()[0].label} starts at ${hm(firstP)} in ${cls.room}`, where: "Corridor" };
}
function pushFeed(d, at, text, to, kind = "info") { d.day.seq = (d.day.seq || 0) + 1; d.day.feed.push({ id: d.day.seq, at, text, to, kind }); if (d.day.feed.length > 400) d.day.feed.splice(0, d.day.feed.length - 400); }
function feedFor(u) {
  const f = DB.day.feed;
  let tags;
  if (u.role === "admin") return f.filter(x => x.to.some(t => !t.startsWith("parent:") && !t.startsWith("teacher:"))).sort((a, b) => b.at - a.at || b.id - a.id);
  if (u.role === "hr") tags = ["hr", "staff"];
  else if (u.role === "teacher") tags = ["staff", "teacher:" + u.id];
  else if (u.role === "transport") tags = ["staff", "crew:" + staffById(u.id).bus];
  else if (u.role === "parent") tags = ["parents", ...u.kids.map(k => "parent:" + k)];
  else tags = ["staff"];
  return f.filter(x => x.to.some(t => tags.includes(t))).sort((a, b) => b.at - a.at || b.id - a.id);
}
function busForStaff(id) { return DB.buses.find(b => b.driver === id || b.conductor === id); }

/* ================= Auto-simulation of other staff ================= */
function isLeader() {
  try {
    const l = JSON.parse(localStorage.getItem(LEADER_KEY) || "null");
    if (!l || l.id === TAB_ID || Date.now() - l.ts > 4000) { localStorage.setItem(LEADER_KEY, JSON.stringify({ id: TAB_ID, ts: Date.now() })); return true; }
  } catch (e) { return true; }
  return false;
}
const TAB_ID = Math.random().toString(36).slice(2);
function simStep() {
  const t = now(), d = load() || DB;
  const work = [];
  const S = d.settings, day = d.day;
  const stp = id => d.staff.find(s => s.id === id);
  const pres = id => !!day.staffAtt[id];
  // People being demoed in an open tab are never driven by the simulation
  let act = {}; try { act = JSON.parse(localStorage.getItem(ACTIVE_KEY) || "{}"); } catch (e) { }
  const exempt = new Set(Object.entries(act).filter(([, v]) => Date.now() - v < 8000).map(([k]) => k));
  const exemptBus = new Set(d.buses.filter(b => exempt.has(b.driver) || exempt.has(b.conductor)).map(b => b.id));
  const periods = d.bell.filter(b => b.kind === "period");
  // Bells (always on)
  const bells = [["tiffin", "start", "Tiffin break has started", "brand"], ["tiffin", "end", "Tiffin break is over. Classes resume", "info"], ["dismissal", "start", "School is over for today. Buses are boarding", "info"]];
  bells.forEach(([id, edge, text, kind]) => { const b = d.bell.find(x => x.id === id); const at = b[edge]; const k = id + edge; if (t >= at && !day.bells[k]) work.push(dd => { if (!dd.day.bells[k]) { dd.day.bells[k] = 1; pushFeed(dd, at, text, ["parents", "staff"], kind); } }); });
  if (S.autoSim) {
    d.staff.forEach(s => {
      if (exempt.has(s.id) || s.arrive == null || pres(s.id) || t < s.arrive) return;
      work.push(dd => {
        if (dd.day.staffAtt[s.id]) return;
        const dist = rint(s.id + "dist", 18, Math.min(180, dd.school.radius - 10));
        const late = s.arrive > dd.settings.reportBy;
        dd.day.staffAtt[s.id] = { at: s.arrive, dist, mode: "Phone GPS", status: late ? "late" : "present" };
        pushFeed(dd, s.arrive, `${s.name} marked attendance, ${dist} m from campus${late ? " (late)" : ""}`, ["hr", "staff"], late ? "warn" : "ok");
      });
    });
    const P = day.prayer;
    if (!exempt.has(P.incharge)) {
      const pr = d.bell.find(b => b.id === "prayer");
      if (t >= pr.start && P.startedAt == null && (pres(P.incharge) || (stp(P.incharge)?.arrive ?? 9999) <= pr.start)) work.push(dd => { if (dd.day.prayer.startedAt == null) { dd.day.prayer.startedAt = pr.start; pushFeed(dd, pr.start, `Morning prayer started, led by ${stp(P.incharge).name}`, ["parents", "staff"], "brand"); } });
      if (t >= pr.end && P.endedAt == null && (P.startedAt != null || t >= pr.start)) work.push(dd => { if (dd.day.prayer.startedAt != null && dd.day.prayer.endedAt == null) { dd.day.prayer.endedAt = pr.end; pushFeed(dd, pr.end, `Prayer is over. Students are going to their classrooms`, ["parents", "staff"], "info"); } });
    }
    const dayAbsent = sid => rnd(sid + "absent-day") < .07 && !["c6A-1", "c8A-1", "c7B-1"].includes(sid);
    periods.forEach((p, i) => d.classes.forEach(c => {
      if (t < p.start) return;
      const tt = d.timetable[c.id][i], key = c.id + ":" + p.id, rec = day.periods[key] || {};
      if (exempt.has(tt.teacher) || rec.manual) return;
      let teacher = tt.teacher, sub = false;
      if (!pres(tt.teacher) && !(rec.teacher && rec.teacher !== tt.teacher)) {
        if (t < p.start + 6) return;
        const busy = new Set(d.classes.map(cc => d.timetable[cc.id][i].teacher));
        const free = d.staff.find(s => s.kind === "teacher" && pres(s.id) && !busy.has(s.id) && !exempt.has(s.id) && !Object.values(day.periods).some(r => r.substitute && r.teacher === s.id && r.pid === p.id));
        if (!free) return;
        teacher = free.id; sub = true;
      } else if (rec.teacher) { teacher = rec.teacher; sub = !!rec.substitute; }
      const ci = p.start + (sub ? 7 : rint(key + "ci", 1, 8)), mk = Math.min(p.end - 1, p.start + rint(key + "mk", 11, 28));
      if (rec.checkIn == null && t >= ci) work.push(dd => {
        const r = dd.day.periods[key] = dd.day.periods[key] || {};
        if (r.checkIn != null) return;
        Object.assign(r, { teacher, pid: p.id, checkIn: ci, late: ci > p.start + dd.settings.checkinWindow, substitute: sub, primary: tt.teacher });
        if (sub) pushFeed(dd, ci, `${stp(teacher).name} is taking ${c.name}, ${p.label} for ${stp(tt.teacher).name} (absent)`, ["staff"], "warn");
      });
      if (rec.markedAt == null && t >= mk) work.push(dd => {
        const r = dd.day.periods[key] = dd.day.periods[key] || { teacher, pid: p.id, checkIn: ci, substitute: sub, primary: tt.teacher };
        if (r.markedAt != null) return;
        const att = {}; dd.students.filter(s => s.cls === c.id).forEach(s => { att[s.id] = dayAbsent(s.id) ? "A" : "P"; });
        Object.assign(r, { att, markedAt: mk, by: r.teacher || teacher });
        const a = Object.values(att).filter(x => x === "A").length, tot = Object.keys(att).length;
        pushFeed(dd, mk, `${c.name}, ${p.label}: ${tot - a} of ${tot} present, marked by ${stp(r.by).name}`, ["staff"], a ? "warn" : "ok");
        if (r.substitute) pushFeed(dd, mk, `Copy: ${stp(r.by).name} marked ${c.name}, ${p.label} attendance for you`, ["teacher:" + r.primary], "info");
        dd.students.filter(s => s.cls === c.id).forEach(s => pushFeed(dd, mk, `${s.name.split(" ")[0]} was marked ${att[s.id] === "A" ? "absent" : "present"} in ${tt.subject} (${p.label})`, ["parent:" + s.id], att[s.id] === "A" ? "bad" : "ok"));
      });
    }));
    const dis = d.bell.find(b => b.id === "dismissal");
    d.buses.forEach(bus => {
      if (exemptBus.has(bus.id) || t < dis.start + 4) return;
      const trip = day.bus[bus.id] || {}, kids = d.students.filter(s => s.bus === bus.id && !dayAbsent(s.id));
      if (!trip.boarded || !Object.keys(trip.boarded).length) work.push(dd => {
        const tr = dd.day.bus[bus.id] = dd.day.bus[bus.id] || { boarded: {}, dropped: {} };
        if (Object.keys(tr.boarded || {}).length) return;
        tr.boarded = {}; kids.forEach((s, i) => { tr.boarded[s.id] = dis.start + 4 + (i % 4); });
        pushFeed(dd, dis.start + 6, `${bus.name}: ${kids.length} students boarded`, ["staff", "crew:" + bus.id], "info");
        kids.forEach(s => pushFeed(dd, tr.boarded[s.id], `${s.name.split(" ")[0]} boarded ${bus.name}`, ["parent:" + s.id], "info"));
      });
      if (trip.startedAt == null && t >= dis.end + 2) work.push(dd => { const tr = dd.day.bus[bus.id]; if (tr && tr.startedAt == null) { tr.startedAt = dis.end + 2; pushFeed(dd, tr.startedAt, `${bus.name} left school`, ["staff", "crew:" + bus.id], "info"); } });
      if (trip.startedAt != null) kids.forEach(s => {
        const eta = stopEta(bus, trip, s.stop);
        if (t >= eta + 1 && !(trip.dropped && trip.dropped[s.id] != null)) work.push(dd => { const tr = dd.day.bus[bus.id]; tr.dropped = tr.dropped || {}; if (tr.dropped[s.id] == null) { tr.dropped[s.id] = eta + 1; pushFeed(dd, eta + 1, `${s.name.split(" ")[0]} was dropped at ${bus.stops[s.stop].name}`, ["parent:" + s.id, "crew:" + bus.id], "ok"); } });
      });
    });
  }
  if (work.length) commit(dd => work.forEach(w => w(dd)), { quiet: true });
  return work.length > 0;
}

/* ================= Icons ================= */
const I = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  bus: '<path d="M8 6v6M15 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 16v-4M12 16V8M17 16v-7"/>',
  gear: '<path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/>',
  book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  bag: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  play: '<path d="M6 4l14 8-14 8z"/>',
  pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
  reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.7 2.7L3 8"/><path d="M3 3v5h5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  locate: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  door: '<path d="M13 4h3a2 2 0 0 1 2 2v14M2 20h3M13 20h9M10 12v.01M13 4.6v16.8a1 1 0 0 1-1.2 1L5 21V5.6a2 2 0 0 1 1.5-1.9l5.3-1.3a1 1 0 0 1 1.2 1z"/>',
  hands: '<path d="M12 21c-4 0-6-3-6-6V9l3-6 2 1-1 5h4l-1-5 2-1 3 6v6c0 3-2 6-6 6z"/>',
  present: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m9 12 2 2 4-4"/>',
  copy: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
  split: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  bank: '<path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3"/>',
  phone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>'
};
const ic = (n, c = "ico") => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${I[n] || ""}</svg>`;
const CREST = (cls = "crest") => `<svg class="${cls}" viewBox="0 0 44 52" aria-hidden="true"><path d="M22 1.5 42 7.2V26c0 12.6-8.6 20.6-20 24.6C10.6 46.6 2 38.6 2 26V7.2z" fill="var(--brand)"/><path d="M22 5 38.8 9.8V26c0 10.6-7 17.4-16.8 21C12.2 43.4 5.2 36.6 5.2 26V9.8z" fill="none" stroke="#e3a03a" stroke-width=".9"/><path d="M14.5 13.2c2.6-.9 5-.6 7.5.9 2.5-1.5 4.9-1.8 7.5-.9v6c-2.6-.9-5-.6-7.5.9-2.5-1.5-4.9-1.8-7.5-.9z" fill="#e3a03a"/><text x="22" y="31.5" text-anchor="middle" font-family="Figtree,system-ui,sans-serif" font-weight="600" font-size="9.6" letter-spacing=".4" fill="#fff">DEMO</text><text x="22" y="39.6" text-anchor="middle" font-family="Figtree,system-ui,sans-serif" font-weight="500" font-size="6.2" letter-spacing=".6" fill="#e3a03a">SCHOOL</text></svg>`;

/* ================= Small components ================= */
const av = (id, name, size = 32) => `<span class="av" style="background:${avColor(id)};width:${size}px;height:${size}px;font-size:${Math.round(size * .37)}px">${esc(initials(name))}</span>`;
const who = (id, name, sub) => `<div class="who">${av(id, name)}<div style="min-width:0"><b>${esc(name)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</div></div>`;
const badge = (text, tone = "") => `<span class="badge ${tone}">${esc(text)}</span>`;
const card = (title, body, opts = {}) => `<section class="card ${opts.cls || ""}" ${opts.id ? `id="${opts.id}"` : ""}>${title ? `<div class="card-h"><div><h2>${title}</h2>${opts.sub ? `<p>${opts.sub}</p>` : ""}</div>${opts.right ? `<div class="r">${opts.right}</div>` : ""}</div>` : ""}<div class="card-b ${opts.flush ? "flush" : ""}">${body}</div></section>`;
const kpi = (l, v, n) => `<div class="kpi"><div class="l">${l}</div><div class="v">${v}</div>${n ? `<div class="n">${n}</div>` : ""}</div>`;
const note = (text, tone = "", icon = "clock") => `<div class="note ${tone}">${ic(icon)}<div>${text}</div></div>`;
const toneOf = k => ({ ok: "ok", bad: "bad", warn: "warn", info: "info", brand: "brand" }[k] || "");
function feedHTML(items, limit = 30, empty = "Nothing yet today") {
  if (!items.length) return `<div class="empty">${empty}</div>`;
  return `<div class="feed">${items.slice(0, limit).map(f => `<div class="fi ${f.id > lastSeenFeed ? "new" : ""}"><time>${hm(f.at)}</time><div><span class="k ${toneOf(f.kind)}"></span>${esc(f.text)}</div></div>`).join("")}</div>`;
}
let lastSeenFeed = Infinity;

/* ================= Character ================= */
function kidSVG(pose, g) {
  const skin = "#c68a64", hair = "#2a211c", navy = "#26417a", shirt = "#ffffff", edge = "#d8d2c8", cheek = "#e7a48a";
  const girl = g === "f";
  const eyesOpen = `<g class="k-blink"><circle cx="33" cy="38" r="2.2" fill="${hair}"/><circle cx="47" cy="38" r="2.2" fill="${hair}"/></g>`;
  const eyesClosed = `<path d="M30 38q3 2.4 6 0M44 38q3 2.4 6 0" stroke="${hair}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  const eyesDown = `<path d="M30.5 39.5q2.5 1.4 5 0M44.5 39.5q2.5 1.4 5 0" stroke="${hair}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  const mouth = pose === "absent" ? `<path d="M36 47h8" stroke="#7a4a32" stroke-width="1.6" stroke-linecap="round"/>` : pose === "eat" ? `<ellipse cx="40" cy="47" rx="3" ry="2.2" fill="#7a4a32"/>` : `<path d="M35 45.5q5 4 10 0" stroke="#7a4a32" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  const eyes = pose === "pray" ? eyesClosed : (pose === "read" || pose === "eat") ? eyesDown : eyesOpen;
  const head = `<rect x="36" y="46" width="8" height="12" rx="3" fill="${skin}"/>
    <circle cx="40" cy="36" r="18" fill="${skin}"/>
    ${girl ? `<rect x="17" y="30" width="8" height="30" rx="4" fill="${hair}"/><rect x="55" y="30" width="8" height="30" rx="4" fill="${hair}"/><circle cx="21" cy="60" r="3" fill="#b8452f"/><circle cx="59" cy="60" r="3" fill="#b8452f"/>` : ""}
    <path d="M21.5 36C20 19 60 19 58.5 36C55 27 47 25 40 25.5 32 25.5 25 28 21.5 36Z" fill="${hair}"/>
    <circle cx="29" cy="43" r="2.6" fill="${cheek}" opacity=".55"/><circle cx="51" cy="43" r="2.6" fill="${cheek}" opacity=".55"/>
    ${eyes}${mouth}`;
  const torso = `<rect x="22" y="56" width="36" height="38" rx="10" fill="${shirt}" stroke="${edge}" stroke-width="1.2"/>
    ${girl ? `<path d="M29 62h22v26H29z" fill="${navy}"/><path d="M29 62l-3-6M51 62l3-6" stroke="${navy}" stroke-width="3" stroke-linecap="round"/>` : `<path d="M40 59l-3.6 5 3.6 18 3.6-18z" fill="${navy}"/>`}
    <path d="M32 56l8 6.5 8-6.5" fill="${shirt}" stroke="${edge}" stroke-width="1.2" stroke-linejoin="round"/>`;
  const lower = girl ? `<path d="M22 86H58L63 112H17Z" fill="${navy}"/>` : `<rect x="24" y="88" width="32" height="20" rx="5" fill="${navy}"/>`;
  const leg = (x, cls) => `<g class="${cls}"><path d="M${x} 104V130" stroke="${skin}" stroke-width="8" stroke-linecap="round"/><path d="M${x} 116V122" stroke="#f2f0ec" stroke-width="8"/><rect x="${x - 7}" y="128" width="14" height="8" rx="4" fill="#2b2724"/></g>`;
  const armDown = (x, dir, cls) => `<g class="${cls}"><path d="M${x} 62L${x + dir * 2} 79" stroke="${edge}" stroke-width="11.5" stroke-linecap="round"/><path d="M${x} 62L${x + dir * 2} 79" stroke="${shirt}" stroke-width="9.5" stroke-linecap="round"/><path d="M${x + dir * 2} 79L${x + dir * 2} 93" stroke="${skin}" stroke-width="7" stroke-linecap="round"/></g>`;
  const legs = leg(34, "k-legl") + leg(46, "k-legr");
  let kid, scene, bg;
  if (pose === "pray") {
    const arms = `<path d="M26 62L32 73" stroke="${edge}" stroke-width="11.5" stroke-linecap="round"/><path d="M26 62L32 73" stroke="${shirt}" stroke-width="9.5" stroke-linecap="round"/><path d="M54 62L48 73" stroke="${edge}" stroke-width="11.5" stroke-linecap="round"/><path d="M54 62L48 73" stroke="${shirt}" stroke-width="9.5" stroke-linecap="round"/>
      <path d="M32 73L38.6 63M48 73L41.4 63" stroke="${skin}" stroke-width="7" stroke-linecap="round"/><path d="M38.6 66L40 54L41.4 66Z" fill="${skin}" stroke="${skin}" stroke-width="3" stroke-linejoin="round"/>`;
    kid = `<g class="k-sway">${legs}${lower}${torso}${arms}${head}</g>`;
    bg = "#f4ecde"; scene = `<circle class="k-glow" cx="186" cy="58" r="26" fill="#f2c879"/><path d="M0 196h240v44H0z" fill="#e2d6c0"/><path d="M14 196h212" stroke="#d3c4a8" stroke-width="2"/>`;
  } else if (pose === "walk") {
    kid = `<g class="k-bob walk">${leg(34, "k-legl")}${leg(46, "k-legr")}${lower}${armDown(23, -1, "k-arml")}${armDown(57, 1, "k-armr")}${torso}${head}</g>`;
    bg = "#e9eef3"; scene = `<path d="M0 198h240v42H0z" fill="#d7dfe8"/><g class="k-road">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${i * 40}" y="214" width="22" height="4" rx="2" fill="#c3cdd9"/>`).join("")}</g><rect x="20" y="40" width="44" height="64" rx="4" fill="#dde4ec"/><rect x="176" y="40" width="44" height="64" rx="4" fill="#dde4ec"/>`;
  } else if (pose === "read") {
    const arms = `<path d="M24 62L26 84" stroke="${edge}" stroke-width="11.5" stroke-linecap="round"/><path d="M24 62L26 84" stroke="${shirt}" stroke-width="9.5" stroke-linecap="round"/><path d="M56 62L54 84" stroke="${edge}" stroke-width="11.5" stroke-linecap="round"/><path d="M56 62L54 84" stroke="${shirt}" stroke-width="9.5" stroke-linecap="round"/><path d="M26 84L33 90M54 84L47 90" stroke="${skin}" stroke-width="7" stroke-linecap="round"/>`;
    const book = `<path d="M40 82L20 78V96L40 100Z" fill="#fff" stroke="${edge}" stroke-width="1.2"/><path d="M40 82L60 78V96L40 100Z" fill="#fff" stroke="${edge}" stroke-width="1.2"/><path class="k-page" d="M40 82L58 78.5V95.5L40 99.5Z" fill="#f6f3ee" stroke="${edge}" stroke-width="1"/><path d="M24 84h11M24 88h11M45 84h10M45 88h10" stroke="#d6d0c6" stroke-width="1.2"/>`;
    kid = `<g>${lower}${torso}${head}${arms}${book}</g>`;
    bg = "#e6eee8"; scene = `<rect x="36" y="22" width="168" height="78" rx="6" fill="#2f4a3e"/><path d="M52 44h46M52 58h70M52 72h36" stroke="#dfe8e1" stroke-width="3" stroke-linecap="round" opacity=".8"/><circle cx="168" cy="60" r="16" stroke="#dfe8e1" stroke-width="3" fill="none" opacity=".8"/><rect x="0" y="166" width="240" height="74" fill="#b98b5e"/><rect x="0" y="166" width="240" height="8" fill="#a57a50"/>`;
  } else if (pose === "eat") {
    const armL = `<path d="M24 62L26 84" stroke="${edge}" stroke-width="11.5" stroke-linecap="round"/><path d="M24 62L26 84" stroke="${shirt}" stroke-width="9.5" stroke-linecap="round"/><path d="M26 84L32 92" stroke="${skin}" stroke-width="7" stroke-linecap="round"/>`;
    const armR = `<g class="k-spoon"><path d="M56 62L58 80" stroke="${edge}" stroke-width="11.5" stroke-linecap="round"/><path d="M56 62L58 80" stroke="${shirt}" stroke-width="9.5" stroke-linecap="round"/><path d="M58 80L58 94" stroke="${skin}" stroke-width="7" stroke-linecap="round"/><path d="M58 94v8" stroke="#9aa3ad" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="58" cy="104" rx="3" ry="2.2" fill="#9aa3ad"/></g>`;
    kid = `<g>${lower}${torso}${head}${armL}${armR}</g>`;
    bg = "#f4ebdf"; scene = `<rect x="0" y="166" width="240" height="74" fill="#c89a6a"/><rect x="0" y="166" width="240" height="8" fill="#b4875a"/><ellipse cx="190" cy="168" rx="30" ry="6" fill="#aeb6bf"/><rect x="162" y="150" width="56" height="18" rx="6" fill="#cfd6dd"/><rect x="166" y="140" width="48" height="12" rx="5" fill="#dde3e8"/><path d="M174 140v-6h32v6" stroke="#aeb6bf" stroke-width="2.4" fill="none"/><ellipse cx="52" cy="166" rx="22" ry="5" fill="#e9e4db"/><ellipse cx="52" cy="163" rx="14" ry="3" fill="#e3a03a"/>`;
  } else if (pose === "bus") {
    const mini = `<circle cx="0" cy="0" r="11" fill="${skin}"/><path d="M-11 0C-12-11 12-11 11 0C9-5 5-6 0-6-5-6-9-5-11 0Z" fill="${hair}"/><circle cx="-4" cy="1" r="1.4" fill="${hair}"/><circle cx="4" cy="1" r="1.4" fill="${hair}"/><path d="M-3 5q3 2.4 6 0" stroke="#7a4a32" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
    kid = `<g transform="translate(-62,-26)"><g class="k-busbob"><rect x="18" y="84" width="196" height="84" rx="16" fill="#e3a03a"/><rect x="18" y="146" width="196" height="10" fill="#c9862a"/>
      ${[0, 1, 2, 3].map(i => `<rect x="${32 + i * 40}" y="98" width="30" height="32" rx="5" fill="#dcebf5"/>`).join("")}<rect x="192" y="98" width="16" height="44" rx="4" fill="#dcebf5"/>
      <g transform="translate(87,118)">${mini}</g><path d="M80 130h14" stroke="${navy}" stroke-width="7"/>
      <g class="k-wheel"><circle cx="62" cy="168" r="16" fill="#2b2724"/><path d="M62 156v24M50 168h24" stroke="#8e8a85" stroke-width="2.2"/></g>
      <g class="k-wheel"><circle cx="176" cy="168" r="16" fill="#2b2724"/><path d="M176 156v24M164 168h24" stroke="#8e8a85" stroke-width="2.2"/></g></g></g>`;
    bg = "#e3ecf4"; scene = `<circle cx="34" cy="92" r="18" fill="#a9c49d"/><rect x="31" y="106" width="6" height="22" fill="#8d6440"/><circle cx="206" cy="84" r="22" fill="#8fae8b"/><rect x="203" y="102" width="6" height="26" fill="#8d6440"/><path d="M0 204h240v36H0z" fill="#8b9096"/><g class="k-road">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${i * 40}" y="226" width="22" height="4" rx="2" fill="#e9e4db"/>`).join("")}</g>`;
  } else if (pose === "home") {
    const wave = `<g class="k-wave"><path d="M57 62L59 79" stroke="${edge}" stroke-width="11.5" stroke-linecap="round"/><path d="M57 62L59 79" stroke="${shirt}" stroke-width="9.5" stroke-linecap="round"/><path d="M59 79L59 93" stroke="${skin}" stroke-width="7" stroke-linecap="round"/></g>`;
    kid = `<g transform="translate(-26,0)">${legs}${lower}${armDown(23, -1, "")}${torso}${wave}${head}</g>`;
    bg = "#edf0e8"; scene = `<path d="M136 92l40-32 40 32v100h-80z" fill="#fff" stroke="#d8d2c8" stroke-width="2"/><path d="M128 96l48-40 48 40" stroke="${navy}" stroke-width="6" fill="none" stroke-linejoin="round"/><rect x="164" y="146" width="24" height="46" rx="3" fill="${navy}"/><rect x="146" y="112" width="18" height="18" rx="2" fill="#dcebf5"/><path d="M0 192h240v48H0z" fill="#c9d5bd"/>`;
  } else {
    kid = `<g>${legs}${lower}${armDown(23, -1, "")}${armDown(57, 1, "")}${torso}${head}</g>`;
    bg = pose === "absent" ? "#f3ecea" : "#eceff3"; scene = `<path d="M0 198h240v42H0z" fill="${pose === "absent" ? "#e6d9d6" : "#dde2e9"}"/>`;
  }
  return `<svg viewBox="0 0 240 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Student status: ${esc(pose)}" ${pose === "absent" ? 'style="filter:saturate(.55)"' : ""}><rect width="240" height="240" fill="${bg}"/>${scene}<g transform="translate(80,64)">${kid}</g></svg>`;
}

/* ================= Geofence radar ================= */
function radarSVG(dist, brg, R) {
  const cx = 100, cy = 100, rr = 56;
  let r = dist == null ? null : dist <= 3 * R ? dist / R * rr : 92;
  r = r == null ? null : Math.min(r, 92);
  const a = (brg || 0) * Math.PI / 180, px = r == null ? 0 : cx + r * Math.sin(a), py = r == null ? 0 : cy - r * Math.cos(a);
  const inside = dist != null && dist <= R;
  return `<svg class="radar" viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="94" fill="#f6f5f2" stroke="var(--line)"/>
    <circle cx="100" cy="100" r="${rr * 2}" fill="none" stroke="var(--line)" stroke-dasharray="3 4"/>
    <circle cx="100" cy="100" r="${rr}" fill="color-mix(in srgb,var(--ok) 10%,#fff)" stroke="var(--ok)" stroke-width="1.5"/>
    <text x="100" y="${100 - rr - 6}" text-anchor="middle" font-size="10" fill="var(--ok)" font-family="Figtree,sans-serif">${R} m</text>
    <g transform="translate(91,88)">${CREST("").replace('class=""', 'width="18" height="22"')}</g>
    ${r != null ? `<line x1="100" y1="100" x2="${px}" y2="${py}" stroke="${inside ? "var(--ok)" : "var(--bad)"}" stroke-dasharray="3 3"/><circle cx="${px}" cy="${py}" r="7" fill="${inside ? "var(--ok)" : "var(--bad)"}" stroke="#fff" stroke-width="2.5"/>` : ""}
  </svg>`;
}

/* ================= Route strip ================= */
function routeSVG(bus, trip, t, mineStop) {
  const W = 640, x0 = 28, x1 = W - 28, last = bus.stops[bus.stops.length - 1].km, X = km => x0 + (x1 - x0) * km / last;
  const pos = busPos(bus, trip, t), bx = X(pos.km);
  return `<div class="route"><svg viewBox="0 0 ${W} 56" role="img" aria-label="Route of ${esc(bus.name)}">
    <line x1="${x0}" y1="40" x2="${x1}" y2="40" stroke="var(--line-strong)" stroke-width="4" stroke-linecap="round"/>
    <line x1="${x0}" y1="40" x2="${bx}" y2="40" stroke="var(--brand)" stroke-width="4" stroke-linecap="round"/>
    <circle cx="${x0}" cy="40" r="7" fill="var(--brand)"/>
    ${bus.stops.map((s, k) => `<circle cx="${X(s.km)}" cy="40" r="${k === mineStop ? 8 : 6}" fill="${pos.km >= s.km - 1e-6 && trip && trip.startedAt != null ? "var(--brand)" : "#fff"}" stroke="${k === mineStop ? "var(--gold)" : "var(--brand)"}" stroke-width="${k === mineStop ? 3 : 2}"/>`).join("")}
    <g transform="translate(${bx - 16},6)"><rect width="32" height="22" rx="6" fill="var(--brand)"/><g transform="translate(7,2) scale(.75)" stroke="#fff" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${I.bus}</g></g>
  </svg><div class="route-ends"><span>School</span><span>${esc(bus.stops[bus.stops.length - 1].name)}</span></div></div>`;
}

/* ================= Session and routing ================= */
let SESSION = null;
function userFrom(uid) {
  const st = staffById(uid);
  if (st) {
    const acc = accessOf(st);
    const role = acc === "full" || acc === "admin" ? "admin" : acc === "hr" ? "hr" : st.kind === "transport" ? "transport" : st.kind === "teacher" ? "teacher" : "staffonly";
    return { id: uid, name: st.name, role, access: acc, title: st.designation };
  }
  const p = DB.parents.find(x => x.id === uid);
  if (p) return { id: uid, name: p.name, role: "parent", kids: p.kids, title: "Parent" };
  return null;
}
const NAVS = {
  admin: [["overview", "Overview", "home"], ["today", "Today and prayer", "clock"], ["staff", "Staff and designations", "users"], ["timetable", "Timetable", "cal"], ["attendance", "Attendance", "present"], ["transport", "Transport", "bus"], ["fees", "Fees", "wallet"], ["settings", "Campus settings", "gear"]],
  hr: [["overview", "Overview", "home"], ["employees", "Employees", "users"], ["hratt", "Attendance", "present"], ["leave", "Leave", "cal"], ["payroll", "Payroll", "wallet"]],
  teacher: [["today", "Today", "home"], ["timetable", "Timetable", "cal"], ["inbox", "Inbox", "bell"], ["leave", "Leave", "file"]],
  transport: [["trip", "Today's trip", "bus"], ["inbox", "Inbox", "bell"]],
  parent: [["live", "Live", "home"], ["bus", "Bus tracking", "bus"], ["progress", "Progress", "chart"], ["fees", "Fees and payments", "wallet"], ["notices", "Notifications", "bell"]],
  staffonly: [["inbox", "Inbox", "bell"]]
};
let VIEW = null, KID = null, MOBILE_NAV = false, NOTIF_OPEN = false;
const drafts = {};
let geoResult = null;

/* ================= Render ================= */
let liveBlocks = [], collecting = false;
function live(id, fn) { if (collecting) liveBlocks.push({ id, fn }); return `<div id="${id}">${fn()}</div>`; }
function refreshLive() {
  collecting = false;
  liveBlocks.forEach(b => { const el = document.getElementById(b.id); if (!el || el.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return; const h = b.fn(); if (el._h !== h) { el.innerHTML = h; el._h = h; } });
  const c = $("#demo-clock"); if (c) c.textContent = hm(now());
  lastSeenFeed = Math.max(...DB.day.feed.map(f => f.id), 0);
}
function render() {
  pendingRender = false;
  liveBlocks = []; collecting = true;
  const params = new URLSearchParams(location.search);
  if (params.get("split") != null) return renderSplit(params);
  const u = SESSION ? userFrom(SESSION.uid) : null;
  if (!u) { $("#root").innerHTML = loginHTML(); return; }
  const nav = NAVS[u.role];
  if (!VIEW || !nav.some(n => n[0] === VIEW)) VIEW = nav[0][0];
  if (u.role === "parent" && (!KID || !u.kids.includes(KID))) KID = u.kids[0];
  const visibleNav = nav.filter(n => !(u.role === "admin" && u.access !== "full" && ["fees", "settings"].includes(n[0])));
  const title = (visibleNav.find(n => n[0] === VIEW) || nav[0])[1];
  const scrollY = window.scrollY;
  $("#root").innerHTML = `<div class="app">
    <aside class="side ${MOBILE_NAV ? "open" : ""}" id="side">
      <a class="side-brand" href="index.html">${CREST()}<div><b>${esc(DB.school.name)}</b><span>School portal</span></div></a>
      <div class="role-pill"><b>${esc(u.name)}</b><span>${esc(u.title)}</span></div>
      <nav class="nav" aria-label="Sections">${visibleNav.map(([id, label, icon]) => `<button class="${VIEW === id ? "on" : ""}" data-act="nav" data-v="${id}">${ic(icon)}${label}</button>`).join("")}</nav>
      <div class="side-foot">
        <a href="index.html">${ic("home")}Back to website</a>
        <button data-act="logout">${ic("out")}Switch user</button>
      </div>
    </aside>
    <div class="main">
      <header class="top">
        <button class="icon-btn menu-btn" data-act="menu" aria-label="Open menu">${ic("menu")}</button>
        <div><h1>${esc(title)}</h1><div class="date">${todayLabel()}</div></div>
        <div class="top-right" style="position:relative">
          ${live("notif-btn", () => `<button class="icon-btn" data-act="notif" aria-label="Notifications">${ic("bell")}${feedFor(u).some(f => f.id > (SESSION.seen || 0)) ? '<span class="dot"></span>' : ""}</button>`)}
          <div class="notif ${NOTIF_OPEN ? "open" : ""}" id="notif"><h3>Notifications</h3>${live("notif-list", () => feedHTML(feedFor(u), 20))}</div>
        </div>
      </header>
      <main class="content" id="content">${viewHTML(u)}</main>
    </div>
  </div>${new URLSearchParams(location.search).get("bar") === "0" ? "" : demoBarHTML()}`;
  if (!isEmbed()) window.scrollTo(0, scrollY);
  collecting = false;
  liveBlocks.forEach(b => { const el = document.getElementById(b.id); if (el) el._h = b.fn(); });
  lastSeenFeed = Math.max(...DB.day.feed.map(f => f.id), 0);
}
function isEmbed() { return new URLSearchParams(location.search).get("embed") === "1"; }
function demoBarHTML() {
  const c = DB.clock;
  const jumps = [["450", "7:30 am  Start of day"], ["470", "7:50 am  Reporting time"], ["480", "8:00 am  Prayer"], ["530", "8:50 am  Period 1"], ["575", "9:35 am  Period 2"], ["665", "11:05 am  Tiffin"], ["695", "11:35 am  Period 4"], ["785", "1:05 pm  Period 6"], ["830", "1:50 pm  School over"], ["842", "2:02 pm  Buses leave"]];
  return `<div class="demo" role="toolbar" aria-label="Demo controls">
    <div class="clock"><span>Demo time</span><b id="demo-clock">${hm(now())}</b></div>
    <div class="grp">
      <button data-act="clock-pause" aria-label="${c.paused ? "Play" : "Pause"}">${ic(c.paused ? "play" : "pause")}</button>
      ${[1, 10, 60].map(s => `<button class="${!c.paused && c.speed === s ? "on" : ""}" data-act="clock-speed" data-s="${s}">${s}×</button>`).join("")}
    </div>
    <select data-act="clock-jump" aria-label="Jump to time"><option value="">Jump to…</option>${jumps.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select>
    <span class="sep hide-sm"></span>
    <label class="sw hide-sm" title="Other staff act on their own so the school feels alive"><input type="checkbox" data-act="autosim" ${DB.settings.autoSim ? "checked" : ""}>Simulate other staff</label>
    <button class="min hide-sm" data-act="split" title="Open two dashboards side by side">${ic("split")}Side by side</button>
    <button data-act="reset-day" title="Start the day again">${ic("reset")}<span class="hide-sm">Reset day</span></button>
  </div>`;
}

/* ================= Login ================= */
function loginHTML() {
  const admins = DB.staff.filter(s => ["full", "admin"].includes(accessOf(s)));
  const hrs = DB.staff.filter(s => accessOf(s) === "hr");
  const teachers = DB.staff.filter(s => s.kind === "teacher" && accessOf(s) === "staff");
  const crew = DB.staff.filter(s => s.kind === "transport");
  const opt = list => list.map(s => `<option value="${s.id}">${esc(s.name)}${s.kind === "teacher" && s.subject ? ", " + esc(s.subject) : s.kind === "transport" ? ", " + esc(s.designation) + " " + esc(busForStaff(s.id)?.name || "") : ""}</option>`).join("");
  const role = (icon, title, sub, list, id) => `<div class="role"><div class="h"><span class="ic">${ic(icon)}</span><div><b>${title}</b><span>${sub}</span></div></div><div class="row"><select class="select" id="who-${id}" aria-label="${title} user">${list}</select><button class="btn btn-primary btn-sm" data-act="login" data-sel="who-${id}">Sign in</button></div></div>`;
  return `<div class="login">
    <div class="login-art"><img src="https://images.pexels.com/photos/3231358/pexels-photo-3231358.jpeg?auto=compress&cs=tinysrgb&w=1400" alt="" onerror="this.remove()"><div class="txt"><h1>${esc(DB.school.name)} portal</h1><p>One place for the principal, HR, teachers, the bus crew and parents. Everything updates live as the school day goes on.</p></div></div>
    <div class="login-main">
      <h2>Sign in</h2>
      <p class="sub">This is a demo, so no password is needed. Pick who you want to be.</p>
      <div class="roles">
        ${role("shield", "Principal and admin", "Designations, timetable, live school", opt(admins), "admin")}
        ${role("users", "HR", "Employees, attendance, leave, payroll", opt(hrs), "hr")}
        ${role("book", "Teacher", "Attendance, prayer, classes", opt(teachers), "teacher")}
        ${role("bus", "Bus crew", "Student boarding and live trip", opt(crew), "crew")}
        ${role("user", "Parent", "Live status, bus, progress, fees", DB.parents.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join(""), "parent")}
        <div class="role"><div class="h"><span class="ic">${ic("split")}</span><div><b>Presenter view</b><span>Teacher and parent side by side</span></div></div><div class="row"><a class="btn btn-secondary btn-sm btn-block" href="?split=1">Open side by side</a></div></div>
      </div>
      <div class="login-foot"><a href="index.html">Back to website</a><span>Demo data is saved in this browser only</span></div>
    </div>
  </div>`;
}
function renderSplit(params) {
  const L = params.get("l") || "t1", R = params.get("r") || "p1";
  const people = [...DB.staff.map(s => [s.id, `${s.name} (${s.designation})`]), ...DB.parents.map(p => [p.id, `${p.name} (Parent)`])];
  const sel = (side, v) => `<select class="select select-sm" data-act="split-pick" data-side="${side}" style="width:auto">${people.map(([id, n]) => `<option value="${id}" ${id === v ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>`;
  $("#root").innerHTML = `<div style="display:flex;align-items:center;gap:12px;height:48px;padding:0 16px;background:#1c1916;color:#e9e4db;font-size:13px"><b style="font-weight:500">Presenter view</b><span style="color:#a8a197">Left</span>${sel("l", L)}<span style="color:#a8a197">Right</span>${sel("r", R)}<a href="portal.html" style="margin-left:auto;color:#e9e4db">Exit</a></div>
    <div class="split" style="height:calc(100vh - 48px)"><iframe title="Left dashboard" src="portal.html?as=${L}&embed=1"></iframe><iframe title="Right dashboard" src="portal.html?as=${R}&embed=1&bar=0"></iframe></div>`;
}

/* ================= Views ================= */
function viewHTML(u) {
  const V = {
    admin: { overview: adminOverview, today: adminToday, staff: adminStaff, timetable: adminTimetable, attendance: adminAttendance, transport: adminTransport, fees: adminFees, settings: adminSettings },
    hr: { overview: hrOverview, employees: hrEmployees, hratt: hrAttendance, leave: hrLeave, payroll: hrPayroll },
    teacher: { today: teacherToday, timetable: teacherTimetable, inbox: inboxView, leave: staffLeave },
    transport: { trip: crewTrip, inbox: inboxView },
    parent: { live: parentLive, bus: parentBus, progress: parentProgress, fees: parentFees, notices: inboxView },
    staffonly: { inbox: inboxView }
  };
  return (V[u.role][VIEW] || (() => ""))(u);
}

/* ---------- Shared bits ---------- */
function staffAttRow(s) {
  const a = DB.day.staffAtt[s.id];
  const bus = busForStaff(s.id);
  const sub = s.kind === "teacher" ? s.subject : bus ? `${s.designation}, ${bus.name}` : s.designation;
  return `<tr><td>${who(s.id, s.name, sub)}</td><td>${esc(s.designation)}</td><td class="num">${a ? hm(a.at) : "—"}</td><td class="num">${a ? fmtDist(a.dist) : "—"}</td><td>${a ? badge(a.status === "late" ? "Late" : "Present", a.status === "late" ? "warn" : "ok") : onLeaveToday(s.id) ? badge("On leave", "info") : now() > DB.settings.reportBy + 30 ? badge("Absent", "bad") : badge("Not yet", "")}</td></tr>`;
}
function onLeaveToday(id) { const d = new Date().toISOString().slice(0, 10); return DB.leaves.some(l => l.staff === id && l.status === "approved" && l.from <= d && l.to >= d); }
function classBoard() {
  const t = now(), slot = slotAt(t);
  return `<div class="board">${DB.classes.map(c => {
    let head = "", rows = "";
    if (slot && slot.kind === "period") {
      const i = pIndex(slot.id), tt = DB.timetable[c.id][i], rec = DB.day.periods[pkey(c.id, slot.id)] || {};
      const tch = rec.teacher || tt.teacher;
      const marked = rec.markedAt != null, n = marked ? Object.values(rec.att).filter(x => x === "P").length : 0, tot = DB.students.filter(s => s.cls === c.id).length;
      head = `${esc(slot.label)} · ${esc(tt.subject)}`;
      rows = `<div><span class="muted">Teacher</span><span>${esc(nm(tch))}${rec.substitute ? " (sub)" : ""}</span></div>
        <div><span class="muted">Check-in</span><span>${rec.checkIn != null ? badge(hm(rec.checkIn), rec.late ? "warn" : "ok") : t > slot.start + DB.settings.checkinWindow ? badge("Missing", "bad") : badge("Waiting", "")}</span></div>
        <div><span class="muted">Attendance</span><span>${marked ? badge(`${n} of ${tot} present`, n < tot ? "warn" : "ok") : badge("Not marked", "")}</span></div>`;
    } else {
      const st = studentStatus(DB.students.find(s => s.cls === c.id), t);
      head = slot ? esc(slot.label) : "Between periods";
      rows = `<div><span class="muted">Now</span><span>${esc(st.title)}</span></div><div><span class="muted">Teacher</span><span>${esc(nm(c.classTeacher))}</span></div>`;
    }
    return `<div class="cls"><h3>${esc(c.name)}<span class="badge plain">${esc(c.room)}</span></h3><div class="sub">${head}</div><div class="rows">${rows}</div></div>`;
  }).join("")}</div>`;
}
function inboxView(u) {
  return card("Notifications", live("inbox-feed", () => feedHTML(feedFor(u), 100, "No notifications yet today")), { flush: true, sub: "Updates for you, newest first" });
}

/* ---------- Admin ---------- */
function adminKpis() {
  const staff = DB.staff, pres = staff.filter(s => present(s.id)), late = pres.filter(s => DB.day.staffAtt[s.id].status === "late");
  let tot = 0, p = 0; Object.values(DB.day.periods).forEach(r => { if (r.att) { const v = Object.values(r.att); tot += v.length; p += v.filter(x => x === "P").length; } });
  const t = now(), slot = slotAt(t);
  let running = 0; if (slot && slot.kind === "period") running = DB.classes.filter(c => (DB.day.periods[pkey(c.id, slot.id)] || {}).checkIn != null).length;
  const term = DB.invoices.filter(i => i.title === "Term 3 tuition fee"), col = term.filter(i => i.paidAt).reduce((a, i) => a + i.amount, 0), due = term.reduce((a, i) => a + i.amount, 0);
  return `<div class="kpis">
    ${kpi("Staff present", `${pres.length}<small> / ${staff.length}</small>`, late.length ? `${late.length} late today` : "Everyone on time so far")}
    ${kpi("Student attendance", tot ? `${Math.round(p / tot * 100)}<small>%</small>` : "—", tot ? `Across ${Object.values(DB.day.periods).filter(r => r.att).length} marked periods` : "No periods marked yet")}
    ${kpi("Classes running", slot && slot.kind === "period" ? `${running}<small> / ${DB.classes.length}</small>` : "—", slot ? esc(slot.label) : "Outside class hours")}
    ${kpi("Term 3 fees collected", inr(col), `${Math.round(col / due * 100)}% of ${inr(due)}`)}
  </div>`;
}
function adminOverview(u) {
  const P = DB.day.prayer;
  return `${live("adm-kpis", adminKpis)}
  <div class="cols c-main">
    <div class="stack">
      ${card("Live classes", live("adm-board", classBoard), { sub: "Updates as teachers check in and mark attendance", right: `<button class="btn btn-secondary btn-sm" data-act="nav" data-v="attendance">Attendance report</button>` })}
      ${card("Staff attendance today", live("adm-staff", () => `<div class="table-wrap"><table class="t"><thead><tr><th>Name</th><th class="hide-xs">Designation</th><th>Time</th><th>Distance</th><th>Status</th></tr></thead><tbody>${DB.staff.map(staffAttRow).join("")}</tbody></table></div>`), { flush: true, sub: `Marked from phone GPS within ${DB.school.radius} m of campus` })}
    </div>
    <div class="stack">
      ${card("Prayer", live("adm-prayer", () => `<div class="li" style="padding:0 0 12px;border:0">${who(P.incharge, nm(P.incharge), "Prayer in-charge today")}</div>${DB.day.prayer.startedAt == null ? note("Prayer has not started yet") : DB.day.prayer.endedAt == null ? note(`Prayer in progress since ${hm(DB.day.prayer.startedAt)}`, "ok", "hands") : note(`Prayer held ${hm(DB.day.prayer.startedAt)} to ${hm(DB.day.prayer.endedAt)}`, "", "check")}`), { right: `<button class="btn btn-secondary btn-sm" data-act="nav" data-v="today">Change</button>` })}
      ${card("Activity", live("adm-feed", () => feedHTML(feedFor(u), 40)), { flush: true, sub: "Everything happening in school, live" })}
    </div>
  </div>`;
}
function adminToday(u) {
  const P = DB.day.prayer, teachers = DB.staff.filter(s => s.kind === "teacher");
  const t = now();
  return `<div class="cols c-2">
    ${card("Prayer in-charge", `<div class="form" style="margin-top:0">
        <div class="field"><label for="pr-inc">Teacher who leads today's prayer</label><select class="select" id="pr-inc" data-act="set-incharge" ${u.access !== "full" && u.access !== "admin" ? "disabled" : ""}>${teachers.map(s => `<option value="${s.id}" ${s.id === P.incharge ? "selected" : ""}>${esc(s.name)} · ${esc(s.subject)}${present(s.id) ? "" : " (not in yet)"}</option>`).join("")}</select><span class="hint">Only this teacher sees the Start prayer button. Parents see their child praying once it starts.</span></div>
        ${live("adm-pr-state", () => DB.day.prayer.startedAt == null ? note("Waiting for the in-charge to start the prayer") : DB.day.prayer.endedAt == null ? note(`Prayer in progress since ${hm(DB.day.prayer.startedAt)}`, "ok", "hands") : note(`Prayer held ${hm(DB.day.prayer.startedAt)} to ${hm(DB.day.prayer.endedAt)}`, "", "check"))}
      </div>`, { sub: "Decided by the principal each day" })}
    ${card("Time to reach classrooms", `<div class="form" style="margin-top:0">
        <div class="field"><label for="tr-min">Minutes after prayer</label><input class="input num" id="tr-min" type="number" min="5" max="60" step="5" value="${DB.settings.transitionMin}"><span class="hint">Parents see "Going to class" during this time. Period 1 starts at ${hm(periodsOnly()[0].start)}.</span></div>
        <div class="field"><label for="ci-min">Minutes a teacher has to check in to a class</label><input class="input num" id="ci-min" type="number" min="5" max="30" step="1" value="${DB.settings.checkinWindow}"><span class="hint">Later check-ins are flagged as late to the principal.</span></div>
        <div><button class="btn btn-primary" data-act="save-times">Save</button></div>
      </div>`)}
  </div>
  <div style="height:20px"></div>
  ${card("Today's bell schedule", live("adm-sched", () => `<div class="sched">${DB.bell.map(b => `<div class="slot ${t >= b.start && t < b.end ? "now" : t >= b.end ? "past" : ""}"><time>${hm(b.start)}</time><div><b>${esc(b.label)}</b><span>Until ${hm(b.end)}</span></div><div>${t >= b.start && t < b.end ? badge("Now", "brand") : t >= b.end ? badge("Done", "") : ""}</div></div>`).join("")}</div>`), { flush: true, sub: "Edit times in Timetable" })}`;
}
function adminStaff(u) {
  const full = u.access === "full";
  const opts = cur => DB.designations.filter(d => d.access !== "full").map(d => `<option ${d.name === cur ? "selected" : ""}>${esc(d.name)}</option>`).join("");
  const ACC = { full: "Full admin", admin: "Admin dashboard", hr: "HR dashboard", staff: "Staff portal", transport: "Bus crew app" };
  return `<div class="cols c-wide">
    ${card("Staff", `<div class="table-wrap"><table class="t"><thead><tr><th>Name</th><th>Designation</th><th class="hide-xs">Department</th><th class="hide-xs">Access</th><th></th></tr></thead><tbody>${DB.staff.map(s => `<tr><td>${who(s.id, s.name, s.subject || s.dept)}</td><td>${s.designation === "Principal" || !full ? esc(s.designation) : `<select class="select select-sm" data-act="set-desig" data-id="${s.id}" aria-label="Designation for ${esc(s.name)}">${opts(s.designation)}</select>`}</td><td class="hide-xs">${esc(s.dept)}</td><td class="hide-xs">${badge(ACC[accessOf(s)] || "Staff portal", accessOf(s) === "full" || accessOf(s) === "admin" ? "brand" : "")}</td><td class="r">${full && s.designation !== "Principal" ? `<button class="btn btn-ghost btn-sm" data-act="rm-staff" data-id="${s.id}" aria-label="Remove ${esc(s.name)}">${ic("x")}</button>` : ""}</td></tr>`).join("")}</tbody></table></div>`, { flush: true, sub: full ? "Change a designation and it takes effect straight away" : "Only the principal can change designations", right: full ? `<button class="btn btn-primary btn-sm" data-act="add-staff">${ic("plus")}Add staff</button>` : "" })}
    <div class="stack">
      ${card("Designations", `<div class="list">${DB.designations.map(d => `<div class="li" style="padding:10px 0"><div class="grow"><b>${esc(d.name)}</b><span>${ACC[d.access]}</span></div><span class="muted num">${DB.staff.filter(s => s.designation === d.name).length}</span></div>`).join("")}</div>
        ${full ? `<div class="form"><div class="field"><label for="nd-name">New designation</label><input class="input" id="nd-name" placeholder="Hostel warden"></div><div class="field"><label for="nd-acc">Access</label><select class="select" id="nd-acc"><option value="staff">Staff portal</option><option value="admin">Admin dashboard</option><option value="hr">HR dashboard</option></select></div><button class="btn btn-secondary" data-act="add-desig">${ic("plus")}Add designation</button></div>` : ""}`, { sub: "What each role can open" })}
    </div>
  </div>`;
}
function adminTimetable(u) {
  const full = u.access === "full" || u.access === "admin";
  const teachers = DB.staff.filter(s => s.kind === "teacher");
  const per = periodsOnly();
  return `${card("Class timetable", `<div class="table-wrap"><table class="tt"><thead><tr><th>Class</th>${DB.bell.filter(b => b.kind === "period" || b.kind === "break").map(b => `<th>${esc(b.label)}<br><span class="muted num" style="font-weight:400">${hm(b.start)}</span></th>`).join("")}</tr></thead><tbody>${DB.classes.map(c => `<tr><td><b style="font-weight:500">${esc(c.name)}</b><br><span class="muted">${esc(c.room)}</span></td>${DB.bell.filter(b => b.kind === "period" || b.kind === "break").map(b => {
      if (b.kind === "break") return `<td><div class="brk">Tiffin</div></td>`;
      const i = per.findIndex(p => p.id === b.id), tt = DB.timetable[c.id][i];
      return `<td><div class="cell"><b>${esc(tt.subject)}</b>${full ? `<select class="select select-sm" style="margin-top:6px" data-act="set-tt" data-c="${c.id}" data-i="${i}" aria-label="Teacher for ${esc(c.name)} ${esc(b.label)}">${teachers.map(s => `<option value="${s.id}" ${s.id === tt.teacher ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select>` : `<span>${esc(nm(tt.teacher))}</span>`}</div></td>`;
    }).join("")}</tr>`).join("")}</tbody></table></div>`, { sub: "Teachers see their own periods from this timetable" })}
  <div style="height:20px"></div>
  ${card("Bell schedule", `<div class="table-wrap"><table class="t"><thead><tr><th>Slot</th><th>Starts</th><th>Ends</th></tr></thead><tbody>${DB.bell.map(b => `<tr><td>${esc(b.label)}</td><td><input class="input num" style="height:34px;max-width:130px" type="time" value="${fromMin(b.start)}" data-act="set-bell" data-id="${b.id}" data-edge="start" ${full ? "" : "disabled"} aria-label="${esc(b.label)} start"></td><td><input class="input num" style="height:34px;max-width:130px" type="time" value="${fromMin(b.end)}" data-act="set-bell" data-id="${b.id}" data-edge="end" ${full ? "" : "disabled"} aria-label="${esc(b.label)} end"></td></tr>`).join("")}</tbody></table></div>`, { flush: true, sub: "Changes apply to every class" })}`;
}
function adminAttendance(u) {
  const per = periodsOnly(), t = now();
  const subs = Object.entries(DB.day.periods).filter(([, r]) => r.substitute && r.markedAt != null);
  return `${card("Student attendance by period", live("att-matrix", () => `<div class="table-wrap"><table class="t"><thead><tr><th>Class</th>${per.map(p => `<th>${esc(p.label)}</th>`).join("")}</tr></thead><tbody>${DB.classes.map(c => `<tr><td><b style="font-weight:500">${esc(c.name)}</b></td>${per.map(p => {
      const r = DB.day.periods[pkey(c.id, p.id)];
      if (r && r.markedAt != null) { const v = Object.values(r.att), n = v.filter(x => x === "P").length; return `<td>${badge(`${n}/${v.length}`, n < v.length ? "warn" : "ok")}${r.lateMark ? `<div class="muted" style="font-size:12px;margin-top:4px">Marked after class</div>` : ""}${r.substitute ? `<div class="muted" style="font-size:12px;margin-top:4px">Sub: ${esc(nm(r.by))}</div>` : ""}</td>`; }
      if (t >= p.end) return `<td>${badge("Not marked", "bad")}</td>`;
      if (t >= p.start) return `<td>${badge("In progress", "info")}</td>`;
      return `<td><span class="muted">—</span></td>`;
    }).join("")}</tr>`).join("")}</tbody></table></div>`), { flush: true, sub: "Live from teachers' devices" })}
  <div style="height:20px"></div>
  <div class="cols c-2">
    ${card("Substitute copies", live("att-subs", () => { const s = Object.entries(DB.day.periods).filter(([, r]) => r.substitute && r.markedAt != null); return s.length ? `<div class="list">${s.map(([k, r]) => { const [cid, pid] = k.split(":"); const v = Object.values(r.att); return `<div class="li">${ic("copy")}<div class="grow"><b>${esc(classById(cid).name)}, ${esc(bellById(pid).label)}</b><span>${esc(nm(r.by))} for ${esc(nm(r.primary))} · ${v.filter(x => x === "P").length} of ${v.length} present · ${hm(r.markedAt)}</span></div></div>`; }).join("")}</div>` : `<div class="empty">No substitute classes today</div>`; }), { flush: true, sub: "A copy also goes to the absent teacher" })}
    ${card("Absent students today", live("att-abs", () => { const a = []; Object.entries(DB.day.periods).forEach(([k, r]) => { if (!r.att) return; Object.entries(r.att).forEach(([sid, v]) => { if (v === "A") a.push([sid, k, r]); }); }); const g = {}; a.forEach(([sid, k]) => { (g[sid] = g[sid] || []).push(bellById(k.split(":")[1]).label.replace("Period ", "P")); }); const ids = Object.keys(g); return ids.length ? `<div class="list">${ids.map(sid => { const s = studentById(sid); return `<div class="li">${who(sid, s.name, classById(s.cls).name)}<span class="muted num" style="margin-left:auto;font-size:13px">${g[sid].join(", ")}</span></div>`; }).join("")}</div>` : `<div class="empty">No absences marked yet</div>`; }), { flush: true })}
  </div>`;
}
function adminTransport(u) {
  const crew = DB.staff.filter(s => s.kind === "transport");
  return `<div class="cols c-2">${DB.buses.map(b => card(`${esc(b.name)} <span class="muted" style="font-weight:400">· ${esc(b.reg)}</span>`, live("adm-bus-" + b.id, () => {
    const tr = DB.day.bus[b.id] || {}, t = now(), pos = busPos(b, tr, t), kids = DB.students.filter(s => s.bus === b.id);
    const st = tr.startedAt == null ? (Object.keys(tr.boarded || {}).length ? "Boarding" : "At school") : pos.state === "done" ? "Trip complete" : pos.state === "stop" ? `At ${b.stops[pos.at].name}` : `Heading to ${b.stops[pos.next].name}`;
    return `<div class="grid2">
      <div class="field"><label>Driver</label><select class="select" data-act="set-crew" data-bus="${b.id}" data-role="driver">${crew.filter(s => s.designation === "Driver").map(s => `<option value="${s.id}" ${s.id === b.driver ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></div>
      <div class="field"><label>Conductor</label><select class="select" data-act="set-crew" data-bus="${b.id}" data-role="conductor">${crew.filter(s => s.designation === "Conductor").map(s => `<option value="${s.id}" ${s.id === b.conductor ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></div></div>
      <div style="margin:16px -20px 0">${routeSVG(b, tr, t, -1)}</div>
      <div class="rows" style="display:grid;gap:8px;font-size:14px;margin-top:8px">
        <div style="display:flex;justify-content:space-between"><span class="muted">Status</span>${badge(st, tr.startedAt != null && pos.state !== "done" ? "info" : "")}</div>
        <div style="display:flex;justify-content:space-between"><span class="muted">Students</span><span class="num">${Object.keys(tr.boarded || {}).length} boarded · ${Object.keys(tr.dropped || {}).length} dropped · ${kids.length} on route</span></div>
        <div style="display:flex;justify-content:space-between"><span class="muted">Crew on duty</span><span>${[b.driver, b.conductor].map(id => present(id) ? esc(nm(id).split(" ")[0]) : "").filter(Boolean).join(", ") || "Not marked"}</span></div>
      </div>`;
  }))).join("")}</div>
  <div style="height:20px"></div>${note("Only the driver and conductor assigned to a bus can mark its students. Parents see the bus position and the time it reaches their stop.", "", "shield")}`;
}
function adminFees(u) {
  const term = DB.invoices.filter(i => i.title === "Term 3 tuition fee");
  const all = DB.invoices, paid = all.filter(i => i.paidAt), due = all.filter(i => !i.paidAt);
  const recent = paid.slice().sort((a, b) => (b.paidAt > a.paidAt ? 1 : -1)).slice(0, 10);
  return `<div class="kpis">
    ${kpi("Collected this year", inr(paid.reduce((a, i) => a + i.amount, 0)), `${paid.length} payments`)}
    ${kpi("Outstanding", inr(due.reduce((a, i) => a + i.amount, 0)), `${due.length} invoices`)}
    ${kpi("Term 3 collected", `${Math.round(term.filter(i => i.paidAt).length / term.length * 100)}<small>%</small>`, `${term.filter(i => i.paidAt).length} of ${term.length} students`)}
    ${kpi("Paid online today", inr(paid.filter(i => i.today).reduce((a, i) => a + i.amount, 0)), `${paid.filter(i => i.today).length} payments`)}
  </div>
  <div class="cols c-main">
    ${card("Recent payments", `<div class="table-wrap"><table class="t"><thead><tr><th>Student</th><th>For</th><th class="hide-xs">Method</th><th class="hide-xs">Receipt</th><th class="r">Amount</th></tr></thead><tbody>${recent.map(i => { const s = studentById(i.sid); return `<tr><td>${who(s.id, s.name, classById(s.cls).name)}</td><td>${esc(i.title)}<div class="muted" style="font-size:12px">${esc(i.today ? "Today" : i.paidAt)}</div></td><td class="hide-xs">${esc(i.method)}</td><td class="hide-xs num">${esc(i.receipt)}</td><td class="r num">${inr(i.amount)}</td></tr>`; }).join("")}</tbody></table></div>`, { flush: true })}
    ${card("Term 3 by class", `<div class="marks">${DB.classes.map(c => { const l = term.filter(i => studentById(i.sid).cls === c.id), p = l.filter(i => i.paidAt).length; return `<div class="mk" style="grid-template-columns:90px 1fr 48px"><span>${esc(c.name)}</span><div class="bar"><i style="width:${p / l.length * 100}%"></i></div><span class="v">${p}/${l.length}</span></div>`; }).join("")}</div>`, { sub: "Students who have paid" })}
  </div>`;
}
function adminSettings(u) {
  const s = DB.school;
  return `<div class="cols c-2">
    ${card("Campus location for attendance", `<div class="form" style="margin-top:0">
      <div class="grid2"><div class="field"><label for="cs-lat">Latitude</label><input class="input num" id="cs-lat" inputmode="decimal" value="${s.lat}"></div><div class="field"><label for="cs-lng">Longitude</label><input class="input num" id="cs-lng" inputmode="decimal" value="${s.lng}"></div></div>
      <div class="field"><label for="cs-rad">Attendance radius <span class="num" id="rad-v">${s.radius} m</span></label><input id="cs-rad" type="range" min="50" max="1000" step="25" value="${s.radius}"><span class="hint">Staff can mark attendance only inside this distance from the campus point</span></div>
      <div class="field"><label for="cs-rep">Staff reporting time</label><input class="input num" id="cs-rep" type="time" value="${fromMin(DB.settings.reportBy)}" style="max-width:160px"><span class="hint">Attendance after this time is marked late</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-primary" data-act="save-campus">Save</button><button class="btn btn-secondary" data-act="campus-here">${ic("locate")}Use my current location</button></div>
      <div class="hint" id="campus-msg"></div>
    </div>`, { sub: "Teachers' phones check their distance from this point" })}
    ${card("Map", `<div style="border-radius:12px;overflow:hidden;border:1px solid var(--line);aspect-ratio:4/3;background:var(--raised)"><iframe title="Campus map" style="width:100%;height:100%;border:0" loading="lazy" src="https://maps.google.com/maps?q=${s.lat},${s.lng}&z=16&output=embed"></iframe></div><div style="display:flex;justify-content:center;margin-top:16px">${radarSVG(null, 0, s.radius)}</div>`, { sub: "The green circle is the attendance area" })}
  </div>`;
}

/* ---------- HR ---------- */
function histFor(id) { // last 14 working days before today
  const s = staffById(id), out = [];
  for (let k = 14; k >= 1; k--) { const r = rnd(id + "h" + k); out.push(id === "t8" && k <= 2 ? "a" : (id === "c2" && k === 3) ? "v" : r < .06 ? "v" : r < .14 ? "l" : r < .17 && s.kind !== "leadership" ? "a" : "p"); }
  return out;
}
function payFor(s) {
  const basic = s.basic, hra = Math.round(basic * .2), da = Math.round(basic * .1), gross = basic + hra + da;
  const pf = Math.round(basic * .12), pt = 200, lop = histFor(s.id).filter(x => x === "a").length, lopAmt = Math.round(gross / 26 * lop);
  return { basic, hra, da, gross, pf, pt, lop, lopAmt, net: gross - pf - pt - lopAmt };
}
function hrOverview(u) {
  const depts = [...new Set(DB.staff.map(s => s.dept))];
  const pend = DB.leaves.filter(l => l.status === "pending");
  const net = DB.staff.reduce((a, s) => a + payFor(s).net, 0);
  return `${live("hr-kpis", () => `<div class="kpis">${kpi("Employees", DB.staff.length, `${depts.length} departments`)}${kpi("Present today", `${DB.staff.filter(s => present(s.id)).length}<small> / ${DB.staff.length}</small>`, "From phone GPS check-ins")}${kpi("Leave requests", DB.leaves.filter(l => l.status === "pending").length, "Waiting for approval")}${kpi("December payroll", inr(net), DB.payroll.processedAt ? "Processed" : "Not run yet")}</div>`)}
  <div class="cols c-main">
    <div class="stack">
      ${card("Pending leave", pend.length ? `<div class="list">${pend.map(l => leaveRow(l, true)).join("")}</div>` : `<div class="empty">No pending requests</div>`, { flush: true, right: `<button class="btn btn-secondary btn-sm" data-act="nav" data-v="leave">All leave</button>` })}
      ${card("Today's attendance", live("hr-att", () => `<div class="table-wrap"><table class="t"><thead><tr><th>Name</th><th class="hide-xs">Designation</th><th>Time</th><th>Distance</th><th>Status</th></tr></thead><tbody>${DB.staff.map(staffAttRow).join("")}</tbody></table></div>`), { flush: true })}
    </div>
    <div class="stack">
      ${card("Headcount by department", `<div class="marks">${depts.map(d => { const n = DB.staff.filter(s => s.dept === d).length; return `<div class="mk" style="grid-template-columns:110px 1fr 32px"><span>${esc(d)}</span><div class="bar"><i style="width:${n / DB.staff.length * 100}%"></i></div><span class="v">${n}</span></div>`; }).join("")}</div>`)}
      ${card("Activity", live("hr-feed", () => feedHTML(feedFor(u), 20)), { flush: true })}
    </div>
  </div>`;
}
function hrEmployees(u) {
  return card("Employees", `<div class="table-wrap"><table class="t"><thead><tr><th>Name</th><th>Designation</th><th class="hide-xs">Department</th><th class="hide-xs">Joined</th><th class="hide-xs">Phone</th><th>Today</th><th></th></tr></thead><tbody>${DB.staff.map(s => `<tr><td>${who(s.id, s.name, s.email)}</td><td>${esc(s.designation)}</td><td class="hide-xs">${esc(s.dept)}</td><td class="hide-xs num">${new Date(s.joined).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</td><td class="hide-xs num">${esc(s.phone)}</td><td>${present(s.id) ? badge("Present", "ok") : onLeaveToday(s.id) ? badge("On leave", "info") : badge("Not in", "")}</td><td class="r"><button class="btn btn-ghost btn-sm" data-act="profile" data-id="${s.id}">View</button></td></tr>`).join("")}</tbody></table></div>`, { flush: true, sub: `${DB.staff.length} people`, right: `<button class="btn btn-primary btn-sm" data-act="add-staff">${ic("plus")}Add employee</button>` });
}
function hrAttendance(u) {
  return card("Last 14 working days", `<div class="legend" style="padding:0 20px 12px"><span><i style="background:color-mix(in srgb,var(--ok) 70%,#fff)"></i>Present</span><span><i style="background:color-mix(in srgb,var(--warn) 55%,#fff)"></i>Late</span><span><i style="background:color-mix(in srgb,var(--info) 45%,#fff)"></i>Leave</span><span><i style="background:color-mix(in srgb,var(--bad) 60%,#fff)"></i>Absent</span></div>
    <div class="table-wrap"><table class="t"><thead><tr><th>Name</th><th style="min-width:260px">Days</th><th class="r">Present</th><th>Today</th></tr></thead><tbody>${DB.staff.map(s => { const h = histFor(s.id); return `<tr><td>${who(s.id, s.name, s.designation)}</td><td><div class="heat">${h.map(x => `<i class="${x}" title="${{ p: "Present", l: "Late", v: "Leave", a: "Absent" }[x]}"></i>`).join("")}</div></td><td class="r num">${h.filter(x => x === "p" || x === "l").length}/14</td><td>${live("hra-" + s.id, () => present(s.id) ? badge(DB.day.staffAtt[s.id].status === "late" ? "Late" : "Present", DB.day.staffAtt[s.id].status === "late" ? "warn" : "ok") : badge("Not in", ""))}</td></tr>`; }).join("")}</tbody></table></div>`, { flush: true, sub: "Today's column fills in from GPS check-ins" });
}
function leaveRow(l, actions) {
  const s = staffById(l.staff); if (!s) return "";
  return `<div class="li">${av(s.id, s.name)}<div class="grow"><b>${esc(s.name)} · ${esc(l.type)}</b><span>${esc(l.from)}${l.to !== l.from ? " to " + esc(l.to) : ""} · ${l.days} day${l.days > 1 ? "s" : ""} · ${esc(l.reason)}</span></div>${l.status === "pending" && actions ? `<button class="btn btn-ok btn-sm" data-act="leave-ok" data-id="${l.id}">Approve</button><button class="btn btn-danger btn-sm" data-act="leave-no" data-id="${l.id}">Reject</button>` : badge(l.status === "approved" ? "Approved" : l.status === "rejected" ? "Rejected" : "Pending", l.status === "approved" ? "ok" : l.status === "rejected" ? "bad" : "warn")}</div>`;
}
function hrLeave(u) {
  const bal = [["Casual leave", 12], ["Sick leave", 10], ["Earned leave", 15]];
  return `<div class="cols c-wide">${card("Leave requests", `<div class="list">${DB.leaves.slice().reverse().map(l => leaveRow(l, true)).join("") || `<div class="empty">No requests</div>`}</div>`, { flush: true, sub: "Teachers apply from their portal" })}
    ${card("Leave policy", `<div class="list">${bal.map(([n, d]) => `<div class="li" style="padding:10px 0"><div class="grow"><b>${n}</b><span>Per year</span></div><span class="num">${d} days</span></div>`).join("")}</div>`)}</div>`;
}
function hrPayroll(u) {
  const rows = DB.staff.map(s => [s, payFor(s)]), tot = rows.reduce((a, [, p]) => a + p.net, 0);
  return `<div class="kpis">${kpi("Gross pay", inr(rows.reduce((a, [, p]) => a + p.gross, 0)), DB.payroll.month)}${kpi("Deductions", inr(rows.reduce((a, [, p]) => a + p.pf + p.pt + p.lopAmt, 0)), "PF, professional tax, loss of pay")}${kpi("Net pay", inr(tot), `${rows.length} employees`)}${kpi("Status", DB.payroll.processedAt ? "Processed" : "Draft", DB.payroll.processedAt ? "Payslips ready" : "Review and run")}</div>
  ${card(`Payroll, ${esc(DB.payroll.month)}`, `<div class="table-wrap"><table class="t"><thead><tr><th>Employee</th><th class="r">Basic</th><th class="r hide-xs">HRA</th><th class="r hide-xs">DA</th><th class="r hide-xs">PF</th><th class="r hide-xs">Loss of pay</th><th class="r">Net</th><th></th></tr></thead><tbody>${rows.map(([s, p]) => `<tr><td>${who(s.id, s.name, s.designation)}</td><td class="r num">${inr(p.basic)}</td><td class="r num hide-xs">${inr(p.hra)}</td><td class="r num hide-xs">${inr(p.da)}</td><td class="r num hide-xs">−${inr(p.pf)}</td><td class="r num hide-xs">${p.lop ? `−${inr(p.lopAmt)} <span class="muted">(${p.lop}d)</span>` : "—"}</td><td class="r num"><b style="font-weight:500">${inr(p.net)}</b></td><td class="r"><button class="btn btn-ghost btn-sm" data-act="payslip" data-id="${s.id}" ${DB.payroll.processedAt ? "" : "disabled"}>Payslip</button></td></tr>`).join("")}</tbody></table></div>`, { flush: true, sub: "HRA 20% and DA 10% of basic, PF 12% of basic, professional tax ₹200", right: DB.payroll.processedAt ? badge("Processed " + DB.payroll.processedAt, "ok") : `<button class="btn btn-primary btn-sm" data-act="run-payroll">Run payroll</button>` })}`;
}

/* ---------- Teacher ---------- */
function myAttendanceCard(u) {
  const a = DB.day.staffAtt[u.id], R = DB.school.radius;
  if (a) return card("My attendance", `<div class="geo">${radarSVG(a.dist, rint(u.id, 0, 359), R)}<div class="geo-state"><b>Marked at ${hm(a.at)}</b><p>${fmtDist(a.dist)} from campus, inside the ${R} m area. ${a.status === "late" ? "Recorded as late." : "On time."}</p><div class="geo-actions">${badge(a.mode, "plain")}${badge(a.status === "late" ? "Late" : "Present", a.status === "late" ? "warn" : "ok")}</div></div></div>`, { sub: "Marked from your phone's location" });
  const g = geoResult;
  const msg = !g ? `<b>Not marked yet</b><p>Attendance can only be marked within ${R} m of the campus. Reporting time is ${hm(DB.settings.reportBy)}.</p>`
    : g.error ? `<b>Location not available</b><p>${esc(g.error)}</p>`
      : g.dist <= R ? `<b>You are on campus</b><p>${fmtDist(g.dist)} from the campus point.</p>` : `<b>You are ${fmtDist(g.dist)} away</b><p>Move within ${R} m of the campus to mark attendance.</p>`;
  return card("My attendance", `<div class="geo">${radarSVG(g && !g.error ? g.dist : null, g ? g.brg : 0, R)}<div class="geo-state">${msg}<div class="geo-actions">
      <button class="btn btn-primary" data-act="geo-gps">${ic("locate")}Use my location</button>
      <button class="btn btn-secondary btn-sm" data-act="geo-sim" data-d="in">Demo: on campus</button>
      <button class="btn btn-secondary btn-sm" data-act="geo-sim" data-d="out">Demo: 2.4 km away</button>
    </div></div></div>`, { sub: "Your phone checks how far you are from school" });
}
function prayerCard(u) {
  const P = DB.day.prayer, mine = P.incharge === u.id;
  if (!mine) return card("Prayer", `<div class="li" style="padding:0 0 12px;border:0">${who(P.incharge, nm(P.incharge), "Leading today's prayer")}</div>${P.startedAt == null ? note("Not started yet") : P.endedAt == null ? note(`In progress since ${hm(P.startedAt)}`, "ok", "hands") : note(`Held ${hm(P.startedAt)} to ${hm(P.endedAt)}`, "", "check")}`);
  const can = present(u.id);
  return card("You are leading today's prayer", `${P.startedAt == null
    ? `${can ? "" : note("Mark your attendance first", "warn")}<p class="muted" style="margin:${can ? "0" : "12px"} 0 16px;font-size:14px">When you start, parents see their child praying on their dashboard.</p><button class="btn btn-primary btn-lg btn-block" data-act="prayer-start" ${can ? "" : "disabled"}>${ic("hands")}Start prayer</button>`
    : P.endedAt == null ? `${note(`Prayer started at ${hm(P.startedAt)}. Parents can see it now.`, "ok", "hands")}<div style="height:16px"></div><button class="btn btn-secondary btn-lg btn-block" data-act="prayer-end">End prayer</button>`
      : note(`Prayer held ${hm(P.startedAt)} to ${hm(P.endedAt)}. Students have ${DB.settings.transitionMin} min to reach class.`, "", "check")}`, { sub: "Assigned by the principal" });
}
function rosterHTML(key, cid, opts = {}) {
  const rec = DB.day.periods[key] || {};
  const d = drafts[key] = drafts[key] || Object.assign({}, rec.att || Object.fromEntries(DB.students.filter(s => s.cls === cid).map(s => [s.id, "P"])));
  const kids = DB.students.filter(s => s.cls === cid);
  const n = kids.filter(s => d[s.id] === "P").length;
  return `<div class="roster">${kids.map(s => `<div class="rs">${who(s.id, s.name, "Roll " + s.roll)}<div class="seg" role="group" aria-label="${esc(s.name)}"><button class="${d[s.id] === "P" ? "on p" : ""}" data-act="mark" data-k="${key}" data-s="${s.id}" data-v="P">Present</button><button class="${d[s.id] === "A" ? "on a" : ""}" data-act="mark" data-k="${key}" data-s="${s.id}" data-v="A">Absent</button></div></div>`).join("")}</div>
    <div class="roster-foot"><span class="sum num">${n} present · ${kids.length - n} absent</span><div class="r"><button class="btn btn-ghost btn-sm" data-act="mark-all" data-k="${key}" data-c="${cid}">All present</button><button class="btn btn-primary" data-act="submit-att" data-k="${key}" ${opts.modal ? 'data-modal="1"' : ""}>${rec.markedAt != null ? "Update attendance" : "Submit attendance"}</button></div></div>`;
}
function currentClassCard(u) {
  const t = now(), slot = slotAt(t);
  if (!slot || slot.kind !== "period") {
    const next = teacherSchedule(u.id).find(x => x.p.start > t);
    return card("Current class", `<div class="empty" style="padding:8px 0">${slot && slot.kind === "break" ? "Tiffin break" : slot && slot.kind === "prayer" ? "Morning assembly" : "No class right now"}${next ? `. Next: ${esc(next.c.name)}, ${esc(next.tt.subject)} at ${hm(next.p.start)}` : ""}</div>`);
  }
  const mine = teacherSchedule(u.id).find(x => x.p.id === slot.id);
  if (!mine) return card("Current class", `<div class="empty" style="padding:8px 0">You are free this period (${esc(slot.label)})</div>`);
  const key = pkey(mine.c.id, slot.id), rec = DB.day.periods[key] || {}, W = DB.settings.checkinWindow;
  const head = `${esc(mine.c.name)} · ${esc(mine.tt.subject)}${mine.sub ? " · substitute" : ""}`;
  if (rec.checkIn == null || rec.teacher !== u.id) {
    const left = Math.ceil(slot.start + W - t), can = present(u.id);
    return card(head, `${!can ? note("Mark your own attendance first", "warn") : left > 0 ? note(`${esc(slot.label)} started at ${hm(slot.start)}. You have ${left} min to reach ${esc(mine.c.room)} and check in.`, "", "clock") : note(`The ${W} min check-in window has passed. Your check-in will be flagged as late to the principal.`, "warn")}
      <div style="height:16px"></div><button class="btn btn-primary btn-lg btn-block" data-act="checkin" data-k="${key}" data-c="${mine.c.id}" data-p="${slot.id}" ${can ? "" : "disabled"}>${ic("door")}I'm in ${esc(mine.c.room)}</button>`, { sub: `${hm(slot.start)} to ${hm(slot.end)}` });
  }
  return `<section class="card"><div class="card-h"><div><h2>${head}</h2><p>Checked in at ${hm(rec.checkIn)}${rec.late ? " (late)" : ""} · ${rec.markedAt != null ? `attendance marked at ${hm(rec.markedAt)}` : "mark attendance any time before " + hm(slot.end)}</p></div><div class="r">${rec.markedAt != null ? badge("Marked", "ok") : badge("Not marked", "warn")}</div></div><div class="card-b flush">${rosterHTML(key, mine.c.id)}</div></section>`;
}
function teacherToday(u) { return live("t-today", () => teacherTodayInner(u)); }
function teacherTodayInner(u) {
  const t = now();
  const pending = teacherSchedule(u.id).filter(x => t >= x.p.end && !(x.rec && x.rec.markedAt != null));
  const slot = slotAt(t);
  const needSub = [];
  periodsOnly().forEach((p, i) => { if (t >= p.end || t < p.start - 50) return; DB.classes.forEach(c => { const tt = DB.timetable[c.id][i], rec = DB.day.periods[pkey(c.id, p.id)]; if (tt.teacher !== u.id && !present(tt.teacher) && t >= DB.settings.reportBy && !(rec && rec.teacher)) needSub.push({ p, c, tt }); }); });
  const busy = new Set(teacherSchedule(u.id).map(x => x.p.id));
  return `<div class="cols c-2">${myAttendanceCard(u)}${prayerCard(u)}</div>
  <div style="height:20px"></div>
  <div class="cols c-main">
    <div class="stack">
      ${currentClassCard(u)}
      ${pending.length ? card("Attendance still to mark", `<div class="list">${pending.map(x => `<div class="li">${ic("present")}<div class="grow"><b>${esc(x.c.name)} · ${esc(x.tt.subject)}</b><span>${esc(x.p.label)}, ended ${hm(x.p.end)}</span></div><button class="btn btn-secondary btn-sm" data-act="mark-later" data-k="${pkey(x.c.id, x.p.id)}" data-c="${x.c.id}">Mark now</button></div>`).join("")}</div>`, { flush: true, sub: "These periods are over. Marking now is recorded as marked after class" }) : ""}
      ${needSub.length ? card("Classes without a teacher", `<div class="list">${needSub.map(x => `<div class="li">${ic("users")}<div class="grow"><b>${esc(x.c.name)} · ${esc(x.tt.subject)}</b><span>${esc(x.p.label)}, ${hm(x.p.start)}. ${esc(nm(x.tt.teacher))} is absent</span></div><button class="btn btn-secondary btn-sm" data-act="take-sub" data-c="${x.c.id}" data-p="${x.p.id}" ${busy.has(x.p.id) || !present(u.id) ? "disabled" : ""}>Take class</button></div>`).join("")}</div>`, { flush: true, sub: "A copy of your attendance goes to the absent teacher and the principal" }) : ""}
    </div>
    <div class="stack">
      ${card("My day", `<div class="sched">${teacherSchedule(u.id).map(x => { const r = x.rec || {}; const st = r.markedAt != null ? badge("Marked", "ok") : t >= x.p.end ? badge("Pending", "warn") : t >= x.p.start ? badge("Now", "brand") : ""; return `<div class="slot ${t >= x.p.start && t < x.p.end ? "now" : t >= x.p.end ? "past" : ""}"><time>${hm(x.p.start)}</time><div><b>${esc(x.c.name)} · ${esc(x.tt.subject)}</b><span>${esc(x.p.label)}${x.sub ? " · substitute" : ""}</span></div><div>${st}</div></div>`; }).join("")}</div>`, { flush: true })}
      ${card("Inbox", feedHTML(feedFor(u), 8, "No messages"), { flush: true, right: `<button class="btn btn-ghost btn-sm" data-act="nav" data-v="inbox">All</button>` })}
    </div>
  </div>`;
}
function teacherTimetable(u) {
  return card("Today's timetable", `<div class="table-wrap"><table class="tt"><thead><tr><th>Class</th>${periodsOnly().map(p => `<th>${esc(p.label)}<br><span class="muted num" style="font-weight:400">${hm(p.start)}</span></th>`).join("")}</tr></thead><tbody>${DB.classes.map(c => `<tr><td><b style="font-weight:500">${esc(c.name)}</b></td>${periodsOnly().map((p, i) => { const tt = DB.timetable[c.id][i]; const me = tt.teacher === u.id; return `<td><div class="cell" style="${me ? "background:var(--brand-soft);box-shadow:inset 0 0 0 1px var(--brand-line)" : ""}"><b>${esc(tt.subject)}</b><span>${me ? "You" : esc(nm(tt.teacher))}</span></div></td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`, { sub: "Your periods are highlighted" });
}
function staffLeave(u) {
  const mine = DB.leaves.filter(l => l.staff === u.id);
  return `<div class="cols c-2">${card("Apply for leave", `<div class="form" style="margin-top:0">
    <div class="field"><label for="lv-type">Type</label><select class="select" id="lv-type"><option>Casual leave</option><option>Sick leave</option><option>Earned leave</option></select></div>
    <div class="grid2"><div class="field"><label for="lv-from">From</label><input class="input" type="date" id="lv-from"></div><div class="field"><label for="lv-to">To</label><input class="input" type="date" id="lv-to"></div></div>
    <div class="field"><label for="lv-why">Reason</label><input class="input" id="lv-why" placeholder="Family function"></div>
    <div><button class="btn btn-primary" data-act="apply-leave">Send to HR</button></div></div>`, { sub: "HR approves or rejects it from the HR dashboard" })}
    ${card("My requests", mine.length ? `<div class="list">${mine.slice().reverse().map(l => leaveRow(l, false)).join("")}</div>` : `<div class="empty">No requests yet</div>`, { flush: true })}</div>`;
}

/* ---------- Bus crew ---------- */
function crewTrip(u) {
  const bus = busForStaff(u.id);
  if (!bus) return card("No bus assigned", `<div class="empty">Ask the principal to assign you to a bus</div>`);
  return live("crew-trip", () => {
    const t = now(), tr = DB.day.bus[bus.id] || { boarded: {}, dropped: {} }, kids = DB.students.filter(s => s.bus === bus.id);
    const onDuty = present(u.id), dis = bellById("dismissal").start, canBoard = t >= dis - 10;
    const boarded = tr.boarded || {}, dropped = tr.dropped || {}, pos = busPos(bus, tr, t);
    const role = bus.driver === u.id ? "Driver" : "Conductor";
    const nB = Object.keys(boarded).length;
    const top = `<div class="cols c-2">
      ${card(`${esc(bus.name)} · ${esc(bus.reg)}`, `<div class="list">${[bus.driver, bus.conductor].map(id => `<div class="li" style="padding:10px 0">${who(id, nm(id), id === bus.driver ? "Driver" : "Conductor")}${present(id) ? badge("On duty " + hm(DB.day.staffAtt[id].at), "ok") : id === u.id ? `<button class="btn btn-primary btn-sm" data-act="crew-duty">Mark on duty</button>` : badge("Not marked", "")}</div>`).join("")}</div>`, { sub: `You are the ${role.toLowerCase()}` })}
      ${card("Trip", `${tr.startedAt == null ? (canBoard ? note(`${nB} of ${kids.length} students boarded`, nB ? "ok" : "", "users") : note(`Boarding opens at ${hm(dis - 10)}. Use Jump to School over in the demo bar.`, "", "clock")) : pos.state === "done" ? note("Trip complete. All stops reached.", "ok", "check") : note(pos.state === "stop" ? `At ${esc(bus.stops[pos.at].name)}` : `Heading to ${esc(bus.stops[pos.next].name)}`, "", "bus")}
        <div style="height:16px"></div>${tr.startedAt == null ? `<button class="btn btn-primary btn-lg btn-block" data-act="trip-start" ${onDuty && nB ? "" : "disabled"}>${ic("bus")}Start trip</button>${!onDuty ? `<p class="muted" style="font-size:13px;margin-top:8px">Mark yourself on duty first</p>` : !nB ? `<p class="muted" style="font-size:13px;margin-top:8px">Board at least one student first</p>` : ""}` : ""}
        <div style="margin:${tr.startedAt == null ? "16px" : "0"} -20px 0">${routeSVG(bus, tr, t, -1)}</div>`)}
    </div><div style="height:20px"></div>`;
    const rows = kids.map(s => {
      const st = bus.stops[s.stop], eta = tr.startedAt != null ? stopEta(bus, tr, s.stop) : null, reached = eta != null && t >= eta;
      let action;
      if (dropped[s.id] != null) action = badge("Dropped " + hm(dropped[s.id]), "ok");
      else if (tr.startedAt != null) action = boarded[s.id] != null ? `<button class="btn ${reached ? "btn-ok" : "btn-secondary"} btn-sm" data-act="drop" data-s="${s.id}" ${reached && onDuty ? "" : "disabled"}>${reached ? "Mark dropped" : "ETA " + hm(eta)}</button>` : badge("Not on bus", "");
      else action = boarded[s.id] != null ? `<button class="btn btn-secondary btn-sm" data-act="board" data-s="${s.id}" data-v="0" ${onDuty ? "" : "disabled"}>${ic("check")}Boarded</button>` : `<button class="btn btn-primary btn-sm" data-act="board" data-s="${s.id}" data-v="1" ${onDuty && canBoard ? "" : "disabled"}>Mark boarded</button>`;
      return `<div class="li">${who(s.id, s.name, `${classById(s.cls).name} · drop at ${st.name}`)}<div style="margin-left:auto">${action}</div></div>`;
    }).join("");
    return top + card("Students on this bus", `<div class="list">${rows}</div>`, { flush: true, sub: "Only this bus's driver and conductor can mark these students", right: tr.startedAt == null && canBoard && onDuty ? `<button class="btn btn-secondary btn-sm" data-act="board-all">Board all</button>` : "" });
  });
}

/* ---------- Parent ---------- */
function kidTabs(u) {
  if (u.kids.length < 2) return "";
  return `<div class="kids" style="margin-bottom:20px">${u.kids.map(k => { const s = studentById(k); return `<button class="kid-tab ${k === KID ? "on" : ""}" data-act="kid" data-k="${k}">${av(s.id, s.name, 36)}<div><b>${esc(s.name.split(" ")[0])}</b><span>${esc(classById(s.cls).name)}</span></div></button>`; }).join("")}</div>`;
}
function parentLive(u) {
  const s = studentById(KID);
  return `${kidTabs(u)}
  ${live("p-live", () => {
    const t = now(), st = studentStatus(s, t), slot = slotAt(t);
    return `<section class="card live">
      <div class="stage">${kidSVG(st.pose, s.gender)}</div>
      <div class="live-info">
        <div class="live-kicker"><span class="pulse"></span>Live · ${hm(t)}</div>
        <div class="live-title">${esc(st.title)}</div>
        <p class="live-sub">${esc(st.sub)}</p>
        <div class="live-meta"><div>Where<b>${esc(st.where || "—")}</b></div><div>Now<b>${slot ? esc(slot.label) : "—"}</b></div><div>Class<b>${esc(classById(s.cls).name)}</b></div></div>
      </div></section>`;
  })}
  <div style="height:20px"></div>
  <div class="cols c-main">
    ${card(`${esc(s.name.split(" ")[0])}'s day`, live("p-tl", () => feedHTML(feedFor(u).filter(f => f.to.includes("parents") || f.to.includes("parent:" + s.id)), 40, "Updates appear here as the day goes on")), { flush: true, sub: "Live updates from school" })}
    <div class="stack">
      ${s.bus ? card("School bus", live("p-busmini", () => busMini(s)), { right: `<button class="btn btn-ghost btn-sm" data-act="nav" data-v="bus">Track</button>` }) : card("Going home", note("Pickup by parent at the main gate after " + hm(bellById("dismissal").start), "", "door"))}
      ${card("Today's timetable", `<div class="sched">${periodsOnly().map((p, i) => { const tt = DB.timetable[s.cls][i]; return `<div class="slot"><time>${hm(p.start)}</time><div><b>${esc(tt.subject)}</b><span>${esc(nm(tt.teacher))}</span></div><div></div></div>`; }).join("")}</div>`, { flush: true })}
    </div>
  </div>`;
}
function busMini(s) {
  const bus = busById(s.bus), tr = DB.day.bus[bus.id] || {}, t = now();
  const st = bus.stops[s.stop];
  let line;
  if (tr.dropped && tr.dropped[s.id] != null) line = note(`Dropped at ${esc(st.name)} at ${hm(tr.dropped[s.id])}`, "ok", "check");
  else if (tr.startedAt != null && tr.boarded && tr.boarded[s.id] != null) { const eta = stopEta(bus, tr, s.stop); line = t < eta ? note(`Reaching ${esc(st.name)} in ${Math.max(1, Math.ceil(eta - t))} min, around ${hm(eta)}`, "", "bus") : note(`Bus at ${esc(st.name)}`, "warn", "bus"); }
  else if (tr.boarded && tr.boarded[s.id] != null) line = note(`Boarded at ${hm(tr.boarded[s.id])}. Leaving soon`, "", "bus");
  else line = note(`${esc(bus.name)} leaves after school at about ${hm(bellById("dismissal").end + 2)}. Drop at ${esc(st.name)}`, "", "bus");
  return `${line}<div style="margin:12px -20px 0">${routeSVG(bus, tr, t, s.stop)}</div>`;
}
function parentBus(u) {
  const s = studentById(KID);
  if (!s.bus) return `${kidTabs(u)}${card("No school bus", `<div class="empty">${esc(s.name.split(" ")[0])} is picked up from the main gate</div>`)}`;
  const bus = busById(s.bus);
  return `${kidTabs(u)}${live("p-bus", () => {
    const tr = DB.day.bus[bus.id] || {}, t = now(), pos = busPos(bus, tr, t), ll = busLL(bus, pos.km);
    const st = studentStatus(s, t), mine = bus.stops[s.stop];
    const eta = tr.startedAt != null ? stopEta(bus, tr, s.stop) : null;
    return `<div class="cols c-main"><div class="stack">
      <section class="card live"><div class="stage">${kidSVG(st.pose, s.gender)}</div><div class="live-info"><div class="live-kicker"><span class="pulse"></span>Live · ${hm(t)}</div><div class="live-title">${esc(st.title)}</div><p class="live-sub">${esc(st.sub)}</p>
        <div class="live-meta"><div>Drop stop<b>${esc(mine.name)}</b></div><div>Arrives<b>${tr.dropped && tr.dropped[s.id] != null ? hm(tr.dropped[s.id]) : eta != null ? hm(eta) : "After " + hm(bellById("dismissal").end)}</b></div><div>Bus<b>${esc(bus.name)}</b></div></div></div></section>
      ${card("Route", `${routeSVG(bus, tr, t, s.stop)}<div class="stops">${[{ name: "School", km: 0 }, ...bus.stops].map((x, k) => { const idx = k - 1; const done = tr.startedAt != null && pos.km >= x.km - 1e-6; const e = idx >= 0 && tr.startedAt != null ? stopEta(bus, tr, idx) : null; return `<div class="stop ${done ? "done" : ""} ${idx === s.stop ? "mine" : ""}"><span class="dotc"></span><b>${esc(x.name)}${idx === s.stop ? " · your stop" : ""}</b><time>${k === 0 ? (tr.startedAt != null ? "Left " + hm(tr.startedAt) : "") : e != null ? (done ? "Passed " : "ETA ") + hm(e) : ""}</time></div>`; }).join("")}</div>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${ll.lat.toFixed(5)},${ll.lng.toFixed(5)}">${ic("pin")}Bus location on Google Maps</a></div>`, { sub: "The bus moves along this line as it drives" })}
    </div><div class="stack">
      ${card("Crew", `<div class="list">${[bus.driver, bus.conductor].map(id => `<div class="li" style="padding:10px 0">${who(id, nm(id), id === bus.driver ? "Driver" : "Conductor")}${present(id) ? badge("On duty", "ok") : badge("Not marked", "")}</div>`).join("")}</div>`, { sub: `${esc(bus.name)} · ${esc(bus.reg)}` })}
      ${note("Only the driver and conductor of this bus can mark boarding and drop. You get a notification at each step.", "", "shield")}
    </div></div>`;
  })}`;
}
function parentProgress(u) {
  const s = studentById(KID), subj = Object.entries(s.marks);
  const avg = Math.round(subj.reduce((a, [, m]) => a + m.now, 0) / subj.length), prev = Math.round(subj.reduce((a, [, m]) => a + m.prev, 0) / subj.length);
  const C = 2 * Math.PI * 52, att = s.attendancePct;
  return `${kidTabs(u)}<div class="kpis">${kpi("Half-yearly average", `${avg}<small>%</small>`, `${avg >= prev ? "+" : ""}${avg - prev} vs unit test 2`)}${kpi("Attendance this year", `${att}<small>%</small>`, att >= 90 ? "Above the 90% target" : "Below the 90% target")}${kpi("Best subject", esc(subj.slice().sort((a, b) => b[1].now - a[1].now)[0][0]), `${subj.slice().sort((a, b) => b[1].now - a[1].now)[0][1].now}%`)}${kpi("Class teacher", esc(nm(classById(s.cls).classTeacher).split(" ")[0]), esc(classById(s.cls).name))}</div>
  <div class="cols c-main">
    ${card("Marks by subject", `<div class="legend" style="margin-bottom:16px"><span><i style="background:var(--brand)"></i>Half-yearly</span><span><i style="background:var(--line-strong)"></i>Unit test 2</span></div><div class="marks">${subj.map(([k, m]) => `<div class="mk"><span>${esc(k)}</span><div class="bars"><div class="bar"><i style="width:${m.now}%"></i></div><div class="bar prev"><i style="width:${m.prev}%"></i></div></div><span class="v">${m.now}%</span></div>`).join("")}</div>`, { sub: "Percent scored" })}
    <div class="stack">
      ${card("Attendance", `<div style="display:flex;align-items:center;gap:20px"><div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--raised)" stroke-width="10"/><circle cx="60" cy="60" r="52" fill="none" stroke="var(--ok)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C * att / 100} ${C}"/></svg><b>${att}%</b></div><div><p style="font-size:14px">${Math.round(att * 1.6)} of 160 school days</p><p class="muted" style="font-size:13px;margin-top:4px">Updated each period by the subject teacher</p></div></div>`)}
      ${card("Teacher's remarks", `<p style="font-size:15px;line-height:1.6">${esc(s.remark)}</p><div class="li" style="padding:16px 0 0;border:0">${who(classById(s.cls).classTeacher, nm(classById(s.cls).classTeacher), "Class teacher")}</div>`)}
    </div>
  </div>`;
}
function parentFees(u) {
  const s = studentById(KID), inv = DB.invoices.filter(i => i.sid === s.id);
  const due = inv.filter(i => !i.paidAt), paid = inv.filter(i => i.paidAt);
  return `${kidTabs(u)}<div class="kpis">${kpi("Amount due", inr(due.reduce((a, i) => a + i.amount, 0)), due.length ? `${due.length} invoice${due.length > 1 ? "s" : ""}` : "All paid")}${kpi("Paid this year", inr(paid.reduce((a, i) => a + i.amount, 0)), `${paid.length} payments`)}${kpi("Next due date", due.length ? new Date(due.map(i => i.due).sort()[0]).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—", "")}${kpi("Student", esc(s.name.split(" ")[0]), esc(classById(s.cls).name))}</div>
  <div class="cols c-main">
    ${card("Due", due.length ? `<div>${due.map(i => `<div class="inv"><div><b>${esc(i.title)}</b><span>Due ${new Date(i.due).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span></div><span class="amt">${inr(i.amount)}</span><button class="btn btn-primary btn-sm" data-act="pay" data-id="${i.id}">Pay now</button></div>`).join("")}</div>` : `<div class="empty">Nothing due. Thank you</div>`, { flush: true, right: due.length > 1 ? `<button class="btn btn-secondary btn-sm" data-act="pay-all">Pay all ${inr(due.reduce((a, i) => a + i.amount, 0))}</button>` : "" })}
    ${card("Paid", `<div>${paid.map(i => `<div class="inv"><div><b>${esc(i.title)}</b><span>${i.today ? "Today" : esc(i.paidAt)} · ${esc(i.method)} · ${esc(i.receipt)}</span></div><span class="amt">${inr(i.amount)}</span><button class="btn btn-ghost btn-sm" data-act="receipt" data-id="${i.id}">Receipt</button></div>`).join("")}</div>`, { flush: true })}
  </div>`;
}

/* ================= Modals ================= */
function openModal(html) { const m = $("#modal"); $("#modal-box").innerHTML = `<button class="modal-x" data-act="modal-close" aria-label="Close">${ic("x")}</button>` + html; m.classList.add("open"); m.setAttribute("aria-hidden", "false"); setTimeout(() => { const f = $("#modal-box input, #modal-box select, #modal-box .btn"); f && f.focus(); }, 30); }
function closeModal() { const m = $("#modal"); m.classList.remove("open"); m.setAttribute("aria-hidden", "true"); }
let PAY = null;
function payModal(ids) {
  const list = DB.invoices.filter(i => ids.includes(i.id) && !i.paidAt); if (!list.length) return;
  const s = studentById(list[0].sid), total = list.reduce((a, i) => a + i.amount, 0);
  PAY = { ids: list.map(i => i.id), method: PAY?.method || "UPI" };
  const M = [["UPI", "qr", "Google Pay, PhonePe, Paytm"], ["Card", "card", "Debit or credit card"], ["Net banking", "bank", "All major banks"], ["Wallet", "phone", "Paytm, Amazon Pay"]];
  openModal(`<h2>Pay school fees</h2><p class="sub">${esc(s.name)} · ${esc(classById(s.cls).name)}</p>
    <div class="receipt">${list.map(i => `<div><span>${esc(i.title)}</span><b class="num" style="font-weight:500">${inr(i.amount)}</b></div>`).join("")}<div style="border-top:1px solid var(--line);padding-top:8px"><span>Total</span><b class="num" style="font-weight:600">${inr(total)}</b></div></div>
    <div class="field" style="margin-top:20px"><label>Pay with</label><div class="pay-methods" id="pm">${M.map(([n, i, sub]) => `<button class="pm ${PAY.method === n ? "on" : ""}" data-act="pm" data-m="${n}">${ic(i)}<div>${n}<span>${sub}</span></div></button>`).join("")}</div></div>
    <div style="margin-top:16px">${note("Demo only. In the live site this opens the payment gateway (for example Razorpay) and no card or bank details are entered on this page.", "", "shield")}</div>
    <div class="modal-foot"><button class="btn btn-secondary" data-act="modal-close">Cancel</button><button class="btn btn-primary" data-act="pay-go">Pay ${inr(total)}</button></div>`);
}
function receiptModal(i) {
  const s = studentById(i.sid);
  openModal(`<h2>Payment receipt</h2><p class="sub">${esc(DB.school.name)}</p><div class="receipt">
    <div><span>Receipt number</span><b style="font-weight:500">${esc(i.receipt)}</b></div><div><span>Student</span><b style="font-weight:500">${esc(s.name)}, ${esc(classById(s.cls).name)}</b></div>
    <div><span>For</span><b style="font-weight:500">${esc(i.title)}</b></div><div><span>Paid on</span><b style="font-weight:500">${i.today ? new Date().toLocaleDateString("en-IN") : esc(i.paidAt)}</b></div>
    <div><span>Method</span><b style="font-weight:500">${esc(i.method)}</b></div><div style="border-top:1px solid var(--line);padding-top:8px"><span>Amount</span><b class="num" style="font-weight:600">${inr(i.amount)}</b></div></div>
    <div class="modal-foot"><button class="btn btn-secondary" data-act="print">Print</button><button class="btn btn-primary" data-act="modal-close">Done</button></div>`);
}
function staffModal() {
  openModal(`<h2>Add staff member</h2><p class="sub">They can sign in to the portal straight away</p><div class="form">
    <div class="field"><label for="ns-name">Full name</label><input class="input" id="ns-name" placeholder="Rina Choudhury"></div>
    <div class="grid2"><div class="field"><label for="ns-kind">Type</label><select class="select" id="ns-kind"><option value="teacher">Teacher</option><option value="office">Office staff</option><option value="transport">Transport</option></select></div>
    <div class="field"><label for="ns-des">Designation</label><select class="select" id="ns-des">${DB.designations.filter(d => d.access !== "full").map(d => `<option ${d.name === "Teacher" ? "selected" : ""}>${esc(d.name)}</option>`).join("")}</select></div></div>
    <div class="grid2"><div class="field"><label for="ns-sub">Subject or department</label><input class="input" id="ns-sub" placeholder="Chemistry"></div><div class="field"><label for="ns-pay">Basic salary</label><input class="input num" id="ns-pay" type="number" value="35000" min="0" step="500"></div></div>
    <div class="field"><label for="ns-phone">Phone</label><input class="input" id="ns-phone" type="tel" placeholder="+91 98765 43210"></div>
  </div><div class="modal-foot"><button class="btn btn-secondary" data-act="modal-close">Cancel</button><button class="btn btn-primary" data-act="save-staff">Add</button></div>`);
}
function profileModal(id) {
  const s = staffById(id), p = payFor(s), h = histFor(id);
  openModal(`<div style="display:flex;gap:14px;align-items:center">${av(s.id, s.name, 52)}<div><h2>${esc(s.name)}</h2><p class="sub">${esc(s.designation)} · ${esc(s.dept)}</p></div></div>
    <div class="receipt"><div><span>Email</span><b style="font-weight:500">${esc(s.email)}</b></div><div><span>Phone</span><b style="font-weight:500">${esc(s.phone)}</b></div><div><span>Joined</span><b style="font-weight:500">${new Date(s.joined).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</b></div>${s.subject ? `<div><span>Subject</span><b style="font-weight:500">${esc(s.subject)}</b></div>` : ""}<div><span>Net monthly pay</span><b class="num" style="font-weight:500">${inr(p.net)}</b></div></div>
    <div class="field" style="margin-top:16px"><label>Last 14 working days</label><div class="heat">${h.map(x => `<i class="${x}"></i>`).join("")}</div></div>
    <div class="modal-foot"><button class="btn btn-primary" data-act="modal-close">Close</button></div>`);
}
function payslipModal(id) {
  const s = staffById(id), p = payFor(s);
  const row = (a, b, neg) => `<div><span>${a}</span><b class="num" style="font-weight:500">${neg ? "−" : ""}${inr(b)}</b></div>`;
  openModal(`<h2>Payslip, ${esc(DB.payroll.month)}</h2><p class="sub">${esc(s.name)} · ${esc(s.designation)}</p>
    <div class="receipt">${row("Basic", p.basic)}${row("House rent allowance", p.hra)}${row("Dearness allowance", p.da)}<div style="border-top:1px solid var(--line);padding-top:8px"><span>Gross</span><b class="num" style="font-weight:500">${inr(p.gross)}</b></div>${row("Provident fund", p.pf, 1)}${row("Professional tax", p.pt, 1)}${p.lop ? row(`Loss of pay, ${p.lop} days`, p.lopAmt, 1) : ""}<div style="border-top:1px solid var(--line);padding-top:8px"><span>Net pay</span><b class="num" style="font-weight:600">${inr(p.net)}</b></div></div>
    <div class="modal-foot"><button class="btn btn-secondary" data-act="print">Print</button><button class="btn btn-primary" data-act="modal-close">Done</button></div>`);
}
function rosterModal(key, cid) {
  const [, pid] = key.split(":");
  openModal(`<h2>${esc(classById(cid).name)}, ${esc(bellById(pid).label)}</h2><p class="sub">This period is over, so the attendance is recorded as marked after class</p><div style="margin:16px -24px 0" id="modal-roster">${rosterHTML(key, cid, { modal: true })}</div>`);
}

/* ================= Toast ================= */
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 3200); }

/* ================= Actions ================= */
function me() { return SESSION && userFrom(SESSION.uid); }
function markStaff(uid, dist, mode) {
  commit(d => {
    if (d.day.staffAtt[uid]) return;
    const t = Math.floor(now()), late = t > d.settings.reportBy, s = d.staff.find(x => x.id === uid);
    d.day.staffAtt[uid] = { at: t, dist: Math.round(dist), mode, status: late ? "late" : "present" };
    pushFeed(d, t, `${s.name} marked attendance, ${fmtDist(dist)} from campus${late ? " (late)" : ""}`, ["hr", "staff"], late ? "warn" : "ok");
  });
}
function handle(a, el, e) {
  const u = me();
  switch (a) {
    case "login": { const id = $("#" + el.dataset.sel).value; SESSION = { uid: id, seen: 0 }; saveSession(); VIEW = null; KID = null; geoResult = null; MOBILE_NAV = false; NOTIF_OPEN = false; render(); window.scrollTo(0, 0); break; }
    case "logout": SESSION = null; MOBILE_NAV = false; NOTIF_OPEN = false; saveSession(); if (isEmbed()) location.href = "portal.html"; else render(); break;
    case "nav": VIEW = el.dataset.v; MOBILE_NAV = false; NOTIF_OPEN = false; render(); window.scrollTo(0, 0); break;
    case "menu": MOBILE_NAV = !MOBILE_NAV; $("#side").classList.toggle("open", MOBILE_NAV); break;
    case "notif": NOTIF_OPEN = !NOTIF_OPEN; $("#notif").classList.toggle("open", NOTIF_OPEN); if (NOTIF_OPEN) { SESSION.seen = DB.day.seq || 0; saveSession(); const d = $(".icon-btn .dot"); d && d.remove(); } break;
    case "kid": KID = el.dataset.k; render(); break;
    case "modal-close": closeModal(); break;
    case "print": window.print(); break;
    /* demo bar */
    case "clock-pause": { const t = now(); commit(d => { d.clock = { base: Date.now(), sim: t, speed: d.clock.speed, paused: !d.clock.paused }; }); break; }
    case "clock-speed": { const t = now(); commit(d => { d.clock = { base: Date.now(), sim: t, speed: +el.dataset.s, paused: false }; }); break; }
    case "reset-day": if (confirm("Start the demo day again from 7:30 am? Today's attendance, prayer, classes and bus trips are cleared.")) { commit(d => { d.day = freshDay(d.day.prayer.incharge); d.clock = { base: Date.now(), sim: 450, speed: d.clock.speed, paused: false }; }); Object.keys(drafts).forEach(k => delete drafts[k]); geoResult = null; toast("Demo day reset to 7:30 am"); } break;
    case "split": (isEmbed() ? window.top : window).location.href = "portal.html?split=1"; break;
    /* teacher */
    case "geo-sim": { const inside = el.dataset.d === "in", R = DB.school.radius; const dist = inside ? Math.round(R * .35) : 2400, brg = rint(u.id + (inside ? "i" : "o"), 0, 359); geoResult = { dist, brg, sim: true }; if (inside) markStaff(u.id, dist, "Demo location"); else render(); break; }
    case "geo-gps": {
      if (!navigator.geolocation) { geoResult = { error: "This browser cannot share its location." }; render(); break; }
      el.disabled = true; el.innerHTML = ic("locate") + "Finding you…";
      navigator.geolocation.getCurrentPosition(p => {
        const here = { lat: p.coords.latitude, lng: p.coords.longitude }, dist = haversine(DB.school, here);
        geoResult = { dist, brg: bearing(DB.school, here) };
        if (dist <= DB.school.radius) markStaff(u.id, dist, "Phone GPS"); else render();
      }, () => { geoResult = { error: "Location permission was not given. Allow location for this site, or use a demo button." }; render(); }, { enableHighAccuracy: true, timeout: 12000 });
      break;
    }
    case "prayer-start": commit(d => { if (d.day.prayer.startedAt != null) return; const t = Math.floor(now()); d.day.prayer.startedAt = t; pushFeed(d, t, `Morning prayer started, led by ${u.name}`, ["parents", "staff"], "brand"); }); toast("Prayer started. Parents can see it now"); break;
    case "prayer-end": commit(d => { if (d.day.prayer.endedAt != null) return; const t = Math.floor(now()); d.day.prayer.endedAt = t; pushFeed(d, t, `Prayer is over. Students have ${d.settings.transitionMin} min to reach their classrooms`, ["parents", "staff"], "info"); }); break;
    case "checkin": {
      const { k, c, p } = el.dataset;
      commit(d => {
        const t = Math.floor(now()), b = d.bell.find(x => x.id === p), r = d.day.periods[k] = d.day.periods[k] || {};
        const i = d.bell.filter(x => x.kind === "period").findIndex(x => x.id === p), primary = d.timetable[c][i].teacher;
        const late = t > b.start + d.settings.checkinWindow;
        Object.assign(r, { teacher: u.id, pid: p, checkIn: t, late, manual: true, substitute: primary !== u.id, primary });
        const cn = d.classes.find(x => x.id === c).name;
        pushFeed(d, t, `${u.name} checked in to ${cn}, ${b.label}${late ? " (late)" : ""}`, ["staff"], late ? "warn" : "ok");
      });
      break;
    }
    case "mark": { const k = el.dataset.k; drafts[k][el.dataset.s] = el.dataset.v; rerenderRoster(k); break; }
    case "mark-all": { const k = el.dataset.k; Object.keys(drafts[k]).forEach(s => drafts[k][s] = "P"); rerenderRoster(k); break; }
    case "submit-att": {
      const k = el.dataset.k, att = Object.assign({}, drafts[k]), [cid, pid] = k.split(":");
      commit(d => {
        const t = Math.floor(now()), b = d.bell.find(x => x.id === pid), r = d.day.periods[k] = d.day.periods[k] || {};
        const i = d.bell.filter(x => x.kind === "period").findIndex(x => x.id === pid), tt = d.timetable[cid][i];
        const again = r.markedAt != null;
        Object.assign(r, { att, markedAt: t, by: u.id, manual: true, pid, lateMark: t >= b.end, primary: r.primary || tt.teacher, teacher: r.teacher || u.id, substitute: r.substitute || tt.teacher !== u.id });
        const cn = d.classes.find(x => x.id === cid).name, n = Object.values(att).filter(x => x === "P").length, tot = Object.keys(att).length;
        pushFeed(d, t, `${cn}, ${b.label}: ${n} of ${tot} present, ${again ? "updated" : "marked"} by ${u.name}${t >= b.end ? " after class" : ""}`, ["staff"], n < tot ? "warn" : "ok");
        if (r.substitute) pushFeed(d, t, `Copy: ${u.name} marked ${cn}, ${b.label} attendance for you (${n} of ${tot} present)`, ["teacher:" + r.primary], "info");
        d.students.filter(s => s.cls === cid).forEach(s => pushFeed(d, t, `${s.name.split(" ")[0]} was marked ${att[s.id] === "A" ? "absent" : "present"} in ${tt.subject} (${b.label})`, ["parent:" + s.id], att[s.id] === "A" ? "bad" : "ok"));
      });
      delete drafts[k];
      if (el.dataset.modal) closeModal();
      toast("Attendance saved. Parents are updated");
      break;
    }
    case "mark-later": rosterModal(el.dataset.k, el.dataset.c); break;
    case "take-sub": {
      const { c, p } = el.dataset;
      commit(d => {
        const k = c + ":" + p, r = d.day.periods[k] = d.day.periods[k] || {};
        if (r.teacher) return;
        const i = d.bell.filter(x => x.kind === "period").findIndex(x => x.id === p), primary = d.timetable[c][i].teacher, t = Math.floor(now()), b = d.bell.find(x => x.id === p);
        Object.assign(r, { teacher: u.id, pid: p, substitute: true, primary, manual: true });
        if (t >= b.start) { r.checkIn = t; r.late = t > b.start + d.settings.checkinWindow; }
        pushFeed(d, t, `${u.name} is taking ${d.classes.find(x => x.id === c).name}, ${b.label} for ${d.staff.find(x => x.id === primary).name}`, ["staff", "teacher:" + primary], "warn");
      });
      break;
    }
    case "apply-leave": {
      const from = $("#lv-from").value, to = $("#lv-to").value || from, why = $("#lv-why").value.trim() || "Personal";
      if (!from) { toast("Choose the start date"); break; }
      if (to < from) { toast("The end date is before the start date"); break; }
      const days = Math.round((new Date(to) - new Date(from)) / 864e5) + 1;
      commit(d => { d.leaves.push({ id: "L" + Date.now(), staff: u.id, type: $("#lv-type").value, from, to, days, reason: why, status: "pending" }); pushFeed(d, Math.floor(now()), `${u.name} applied for ${days} day${days > 1 ? "s" : ""} of leave`, ["hr"], "info"); });
      toast("Sent to HR");
      break;
    }
    /* crew */
    case "crew-duty": markStaff(u.id, rint(u.id, 10, 60), "Phone GPS"); break;
    case "board": { const bus = busForStaff(u.id), sid = el.dataset.s, on = el.dataset.v === "1"; commit(d => { const tr = d.day.bus[bus.id] = d.day.bus[bus.id] || { boarded: {}, dropped: {} }; tr.boarded = tr.boarded || {}; const t = Math.floor(now()), s = d.students.find(x => x.id === sid); if (on) { tr.boarded[sid] = t; pushFeed(d, t, `${s.name.split(" ")[0]} boarded ${bus.name}, marked by ${u.name}`, ["parent:" + sid, "crew:" + bus.id], "info"); } else delete tr.boarded[sid]; }); break; }
    case "board-all": { const bus = busForStaff(u.id); commit(d => { const tr = d.day.bus[bus.id] = d.day.bus[bus.id] || { boarded: {}, dropped: {} }; tr.boarded = tr.boarded || {}; const t = Math.floor(now()); d.students.filter(s => s.bus === bus.id && tr.boarded[s.id] == null).forEach(s => { tr.boarded[s.id] = t; pushFeed(d, t, `${s.name.split(" ")[0]} boarded ${bus.name}, marked by ${u.name}`, ["parent:" + s.id, "crew:" + bus.id], "info"); }); }); break; }
    case "trip-start": { const bus = busForStaff(u.id); commit(d => { const tr = d.day.bus[bus.id]; if (!tr || tr.startedAt != null) return; const t = Math.floor(now()); tr.startedAt = t; pushFeed(d, t, `${bus.name} left school`, ["staff", "crew:" + bus.id, ...Object.keys(tr.boarded).map(k => "parent:" + k)], "info"); }); toast("Trip started. Parents can track the bus"); break; }
    case "drop": { const bus = busForStaff(u.id), sid = el.dataset.s; commit(d => { const tr = d.day.bus[bus.id]; tr.dropped = tr.dropped || {}; if (tr.dropped[sid] != null) return; const t = Math.floor(now()), s = d.students.find(x => x.id === sid); tr.dropped[sid] = t; pushFeed(d, t, `${s.name.split(" ")[0]} was dropped at ${bus.stops[s.stop].name}, confirmed by ${u.name}`, ["parent:" + sid, "crew:" + bus.id], "ok"); }); break; }
    /* admin */
    case "save-times": { const tr = Math.max(5, Math.min(60, +$("#tr-min").value || 30)), ci = Math.max(5, Math.min(30, +$("#ci-min").value || 15)); commit(d => { d.settings.transitionMin = tr; d.settings.checkinWindow = ci; }); toast("Saved"); break; }
    case "rm-staff": { const s = staffById(el.dataset.id); if (DB.timetable && Object.values(DB.timetable).some(r => r.some(x => x.teacher === s.id))) { toast(`${s.name} is in the timetable. Change their periods first`); break; } if (DB.buses.some(b => b.driver === s.id || b.conductor === s.id)) { toast(`${s.name} is assigned to a bus. Change the crew first`); break; } if (confirm(`Remove ${s.name} from staff?`)) commit(d => { d.staff = d.staff.filter(x => x.id !== s.id); }); break; }
    case "add-staff": staffModal(); break;
    case "save-staff": {
      const name = $("#ns-name").value.trim(); if (!name) { toast("Enter a name"); break; }
      const kind = $("#ns-kind").value, des = $("#ns-des").value, sub = $("#ns-sub").value.trim();
      commit(d => { const id = "n" + Date.now().toString(36); d.staff.push({ id, name, kind, designation: des, dept: kind === "teacher" ? "Academics" : kind === "transport" ? "Transport" : (sub || "Administration"), subject: kind === "teacher" ? sub : "", basic: +$("#ns-pay").value || 30000, arrive: null, joined: new Date().toISOString().slice(0, 10), phone: $("#ns-phone").value.trim() || "—", email: name.toLowerCase().split(" ")[0].replace(/[^a-z]/g, "") + "@uedemoschool.in" }); pushFeed(d, Math.floor(now()), `${name} joined as ${des}`, ["hr", "staff"], "brand"); });
      closeModal(); toast(`${name} added`); break;
    }
    case "add-desig": { const n = $("#nd-name").value.trim(); if (!n) { toast("Enter a designation name"); break; } if (DB.designations.some(d => d.name.toLowerCase() === n.toLowerCase())) { toast("That designation already exists"); break; } commit(d => { d.designations.push({ name: n, access: $("#nd-acc").value }); }); toast("Designation added"); break; }
    case "campus-here": {
      const msg = $("#campus-msg"); if (!navigator.geolocation) { msg.textContent = "This browser cannot share its location"; break; }
      msg.textContent = "Finding your location…";
      navigator.geolocation.getCurrentPosition(p => { $("#cs-lat").value = p.coords.latitude.toFixed(6); $("#cs-lng").value = p.coords.longitude.toFixed(6); msg.textContent = "Location filled in. Press Save to use it"; }, () => { msg.textContent = "Location permission was not given"; }, { enableHighAccuracy: true, timeout: 12000 });
      break;
    }
    case "save-campus": {
      const lat = parseFloat($("#cs-lat").value), lng = parseFloat($("#cs-lng").value), rad = +$("#cs-rad").value, rep = $("#cs-rep").value;
      if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) { toast("Check the latitude and longitude"); break; }
      commit(d => { Object.assign(d.school, { lat, lng, radius: rad }); if (rep) d.settings.reportBy = toMin(rep); }); toast("Campus settings saved"); break;
    }
    /* hr */
    case "leave-ok": case "leave-no": { const ok = a === "leave-ok"; commit(d => { const l = d.leaves.find(x => x.id === el.dataset.id); if (!l || l.status !== "pending") return; l.status = ok ? "approved" : "rejected"; const s = d.staff.find(x => x.id === l.staff); pushFeed(d, Math.floor(now()), `${s ? s.name.split(" ")[0] + "'s" : "A"} ${l.type.toLowerCase()} was ${l.status}`, ["hr", "teacher:" + l.staff], ok ? "ok" : "bad"); }); break; }
    case "run-payroll": if (confirm(`Run payroll for ${DB.payroll.month}?`)) { commit(d => { d.payroll.processedAt = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" }); pushFeed(d, Math.floor(now()), `Payroll for ${d.payroll.month} processed. Payslips are ready`, ["hr", "staff"], "ok"); }); toast("Payroll processed"); } break;
    case "payslip": payslipModal(el.dataset.id); break;
    case "profile": profileModal(el.dataset.id); break;
    /* parent */
    case "pay": payModal([el.dataset.id]); break;
    case "pay-all": payModal(DB.invoices.filter(i => i.sid === KID && !i.paidAt).map(i => i.id)); break;
    case "pm": PAY.method = el.dataset.m; $$("#pm .pm").forEach(b => b.classList.toggle("on", b === el)); break;
    case "pay-go": {
      el.disabled = true; el.textContent = "Processing…";
      setTimeout(() => {
        let first;
        commit(d => { const t = Math.floor(now()); PAY.ids.forEach((id, n) => { const i = d.invoices.find(x => x.id === id); if (!i || i.paidAt) return; Object.assign(i, { paidAt: new Date().toISOString().slice(0, 10), today: true, method: PAY.method, receipt: "RC" + (200000 + Math.floor(Math.random() * 99999)) }); first = first || i; const s = d.students.find(x => x.id === i.sid); pushFeed(d, t, `Fee received: ${inr(i.amount)} for ${s.name}, ${i.title.toLowerCase()} (${PAY.method})`, ["admin", "parent:" + i.sid], "ok"); }); });
        if (first) receiptModal(DB.invoices.find(x => x.id === first.id)); else closeModal();
        toast("Payment successful");
      }, 1200);
      break;
    }
    case "receipt": receiptModal(DB.invoices.find(x => x.id === el.dataset.id)); break;
  }
}
function rerenderRoster(k) {
  const [cid] = k.split(":");
  const host = $("#modal.open #modal-roster") || [...$$(".roster")].map(r => r.parentElement).find(p => p.querySelector(`[data-k="${k}"]`));
  if (host) host.innerHTML = rosterHTML(k, cid, { modal: !!$("#modal.open #modal-roster") });
}
function saveSession() { try { if (SESSION) sessionStorage.setItem(SESSION_KEY, JSON.stringify(SESSION)); else sessionStorage.removeItem(SESSION_KEY); } catch (e) { } }

/* ================= Events ================= */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]");
  if (!el) {
    if (NOTIF_OPEN && !e.target.closest("#notif")) { NOTIF_OPEN = false; const n = $("#notif"); n && n.classList.remove("open"); }
    if (MOBILE_NAV && !e.target.closest("#side")) { MOBILE_NAV = false; const s = $("#side"); s && s.classList.remove("open"); }
    return;
  }
  const a = el.dataset.act;
  if (el.tagName === "SELECT" || (el.tagName === "INPUT" && el.type !== "button")) return;
  if (el.tagName === "A" && !["nav"].includes(a)) { /* links behave normally */ }
  if (a !== "notif" && NOTIF_OPEN && !e.target.closest("#notif")) { NOTIF_OPEN = false; }
  handle(a, el, e);
});
document.addEventListener("change", e => {
  const el = e.target, a = el.dataset && el.dataset.act;
  if (!a) return;
  if (a === "clock-jump" && el.value) { setClock(+el.value); el.value = ""; }
  if (a === "autosim") commit(d => { d.settings.autoSim = el.checked; });
  if (a === "set-incharge") { const id = el.value; commit(d => { d.day.prayer.incharge = id; pushFeed(d, Math.floor(now()), `${d.staff.find(s => s.id === id).name} will lead today's prayer`, ["staff", "teacher:" + id], "brand"); }); toast("Prayer in-charge updated"); }
  if (a === "set-desig") { const id = el.dataset.id, v = el.value; commit(d => { const s = d.staff.find(x => x.id === id); s.designation = v; pushFeed(d, Math.floor(now()), `${s.name} is now ${v}`, ["hr", "staff", "teacher:" + id], "brand"); }); toast("Designation updated"); }
  if (a === "set-tt") { const { c, i } = el.dataset, v = el.value; commit(d => { d.timetable[c][+i].teacher = v; }); toast("Timetable updated"); }
  if (a === "set-bell") { const { id, edge } = el.dataset; if (!el.value) return; commit(d => { const b = d.bell.find(x => x.id === id); b[edge] = toMin(el.value); if (b.end <= b.start) b.end = b.start + 5; }); toast("Bell schedule updated"); }
  if (a === "set-crew") { const { bus, role } = el.dataset, v = el.value; commit(d => { const b = d.buses.find(x => x.id === bus); const other = d.buses.find(x => x.id !== bus && x[role] === v); if (other) other[role] = b[role]; b[role] = v; }); toast("Crew updated"); }
  if (a === "split-pick") { const p = new URLSearchParams(location.search); p.set(el.dataset.side, el.value); location.search = p.toString(); }
});
document.addEventListener("input", e => { if (e.target.id === "cs-rad") { const v = $("#rad-v"); if (v) v.textContent = e.target.value + " m"; } });
document.addEventListener("focusout", () => { if (pendingRender) setTimeout(() => { if (pendingRender && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) render(); }, 50); });
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeModal(); if (NOTIF_OPEN) { NOTIF_OPEN = false; const n = $("#notif"); n && n.classList.remove("open"); } if (MOBILE_NAV) { MOBILE_NAV = false; const s = $("#side"); s && s.classList.remove("open"); } } });

/* Views where every time-based part is a live block: refresh in place so
   animations and scroll are not reset. Other views render fully. */
const LIVE_VIEWS = new Set(["overview", "today", "attendance", "transport", "hratt", "inbox", "notices", "live", "bus", "trip"]);
function softRender() {
  if (new URLSearchParams(location.search).get("split") != null) return;
  const typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && $("#root").contains(document.activeElement);
  if (!SESSION || typing || $("#modal.open")) { pendingRender = !!SESSION && typing; refreshLive(); return; }
  if (LIVE_VIEWS.has(VIEW)) refreshLive(); else render();
}
function heartbeat() {
  if (!SESSION) return;
  const u = me(); if (!u || !["teacher", "transport"].includes(u.role)) return;
  try { const a = JSON.parse(localStorage.getItem(ACTIVE_KEY) || "{}"); a[u.id] = Date.now(); for (const k in a) if (Date.now() - a[k] > 60000) delete a[k]; localStorage.setItem(ACTIVE_KEY, JSON.stringify(a)); } catch (e) { }
}

/* ================= Start ================= */
DB = load();
if (!DB) { DB = seed(); persist(); }
try { SESSION = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch (e) { SESSION = null; }
const asParam = new URLSearchParams(location.search).get("as");
if (asParam && userFrom(asParam)) { SESSION = { uid: asParam, seen: 0 }; saveSession(); }
if (SESSION && !userFrom(SESSION.uid)) SESSION = null;
heartbeat();
render();
setInterval(() => {
  heartbeat();
  const changed = isLeader() && simStep();
  if (changed) softRender(); else refreshLive();
}, 1000);
})();
