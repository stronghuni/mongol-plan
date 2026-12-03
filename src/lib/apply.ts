import type { ListState, Op } from "./types";

export function rid(): string {
  return (
    Math.random().toString(36).slice(2, 8) +
    Math.random().toString(36).slice(2, 6)
  );
}

const trim = (v: unknown) => (typeof v === "string" ? v.trim() : "");

const num = (v: unknown) => {
  const n = typeof v === "number" ? v : parseFloat(String(v));
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
};

const DEFAULT_CATEGORY = "기타";

/** Pure: clones state, applies one op, returns the next state. Safe on client + server. */
export function applyOp(prev: ListState, op: Op): ListState {
  const s: ListState = structuredClone(prev);
  if (!Array.isArray(s.expenses)) s.expenses = [];
  for (const e of s.expenses) {
    if (!Array.isArray(e.participants)) e.participants = [];
    if (e.currency !== "MNT" && e.currency !== "USD" && e.currency !== "KRW")
      e.currency = "MNT";
  }
  if (!Array.isArray(s.itinerary)) s.itinerary = [];
  for (const d of s.itinerary) {
    if (!Array.isArray(d.entries)) d.entries = [];
    if (typeof d.lodging !== "string") d.lodging = "";
    if (typeof d.meals !== "string") d.meals = "";
  }
  for (const list of [s.personal, s.shared])
    for (const it of list) if (!it.category) it.category = DEFAULT_CATEGORY;
  switch (op.type) {
    case "add_member": {
      const name = trim(op.name);
      if (name && !s.members.includes(name)) s.members.push(name);
      break;
    }
    case "remove_member": {
      s.members = s.members.filter((m) => m !== op.name);
      for (const it of s.shared)
        it.assignees = it.assignees.filter((a) => a !== op.name);
      break;
    }
    case "add_item": {
      const name = trim(op.name);
      if (name)
        s[op.section].push({
          id: rid(),
          name,
          done: false,
          assignees: [],
          category: trim(op.category) || DEFAULT_CATEGORY,
        });
      break;
    }
    case "remove_item": {
      s[op.section] = s[op.section].filter((it) => it.id !== op.id);
      break;
    }
    case "restore_item": {
      if (op.item && !s[op.section].some((it) => it.id === op.item.id))
        s[op.section].push({
          ...op.item,
          category: op.item.category || DEFAULT_CATEGORY,
        });
      break;
    }
    case "toggle_item": {
      const it = s[op.section].find((i) => i.id === op.id);
      if (it) it.done = !it.done;
      break;
    }
    case "rename_item": {
      const name = trim(op.name);
      const it = s[op.section].find((i) => i.id === op.id);
      if (it && name) it.name = name;
      break;
    }
    case "set_item_category": {
      const it = s[op.section].find((i) => i.id === op.id);
      if (it) it.category = trim(op.category) || DEFAULT_CATEGORY;
      break;
    }
    case "add_assignee": {
      const it = s.shared.find((i) => i.id === op.id);
      if (
        it &&
        s.members.includes(op.member) &&
        !it.assignees.includes(op.member)
      )
        it.assignees.push(op.member);
      break;
    }
    case "remove_assignee": {
      const it = s.shared.find((i) => i.id === op.id);
      if (it) it.assignees = it.assignees.filter((a) => a !== op.member);
      break;
    }
    case "add_expense": {
      const desc = trim(op.desc);
      const amount = num(op.amount);
      if (desc || amount) {
        const participants = Array.isArray(op.participants)
          ? op.participants.filter((m) => s.members.includes(m))
          : [];
        const currency =
          op.currency === "USD" || op.currency === "KRW" ? op.currency : "MNT";
        s.expenses.push({ id: rid(), desc, amount, currency, participants });
      }
      break;
    }
    case "set_expense_currency": {
      const e = s.expenses.find((x) => x.id === op.id);
      if (e)
        e.currency =
          op.currency === "USD" || op.currency === "KRW" ? op.currency : "MNT";
      break;
    }
    case "remove_expense": {
      s.expenses = s.expenses.filter((e) => e.id !== op.id);
      break;
    }
    case "restore_expense": {
      if (op.expense && !s.expenses.some((e) => e.id === op.expense.id))
        s.expenses.push({
          ...op.expense,
          participants: Array.isArray(op.expense.participants)
            ? op.expense.participants
            : [],
        });
      break;
    }
    case "update_expense": {
      const e = s.expenses.find((x) => x.id === op.id);
      if (e) {
        if (op.desc !== undefined) e.desc = trim(op.desc);
        if (op.amount !== undefined) e.amount = num(op.amount);
      }
      break;
    }
    case "add_participant": {
      const e = s.expenses.find((x) => x.id === op.id);
      if (
        e &&
        s.members.includes(op.member) &&
        !e.participants.includes(op.member)
      )
        e.participants.push(op.member);
      break;
    }
    case "remove_participant": {
      const e = s.expenses.find((x) => x.id === op.id);
      if (e) e.participants = e.participants.filter((m) => m !== op.member);
      break;
    }
    case "add_day": {
      const title = trim(op.title) || `${s.itinerary.length + 1}일차`;
      s.itinerary.push({ id: rid(), title, entries: [], lodging: "", meals: "" });
      break;
    }
    case "remove_day": {
      s.itinerary = s.itinerary.filter((d) => d.id !== op.id);
      break;
    }
    case "restore_day": {
      if (op.day && !s.itinerary.some((d) => d.id === op.day.id)) {
        const i = Math.max(0, Math.min(op.index ?? s.itinerary.length, s.itinerary.length));
        s.itinerary.splice(i, 0, op.day);
      }
      break;
    }
    case "rename_day": {
      const d = s.itinerary.find((x) => x.id === op.id);
      if (d && trim(op.title)) d.title = trim(op.title);
      break;
    }
    case "update_day": {
      const d = s.itinerary.find((x) => x.id === op.id);
      if (d) {
        if (op.lodging !== undefined) d.lodging = trim(op.lodging);
        if (op.meals !== undefined) d.meals = trim(op.meals);
      }
      break;
    }
    case "add_entry": {
      const d = s.itinerary.find((x) => x.id === op.dayId);
      const text = trim(op.text);
      if (d && (text || trim(op.time)))
        d.entries.push({ id: rid(), time: trim(op.time), text });
      break;
    }
    case "remove_entry": {
      const d = s.itinerary.find((x) => x.id === op.dayId);
      if (d) d.entries = d.entries.filter((e) => e.id !== op.id);
      break;
    }
    case "update_entry": {
      const d = s.itinerary.find((x) => x.id === op.dayId);
      const e = d?.entries.find((x) => x.id === op.id);
      if (e) {
        if (op.time !== undefined) e.time = trim(op.time);
        if (op.text !== undefined) e.text = trim(op.text);
      }
      break;
    }
  }
  s.updatedAt = prev.updatedAt;
  return s;
}
