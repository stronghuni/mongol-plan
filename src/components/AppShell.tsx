"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Tent,
  Users,
  Wallet,
  CalendarDays,
  MountainSnow,
  X,
  Plus,
  Check,
  Trash2,
  HelpCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Clock,
  BedDouble,
  Utensils,
  ListChecks,
  type LucideIcon,
} from "lucide-react";
import { applyOp } from "@/lib/apply";
import { MEMBER_COLORS as AVATAR_COLORS, memberColor } from "@/lib/colors";
import type {
  Currency,
  Expense,
  Item,
  ItineraryDay,
  ItineraryEntry,
  ListState,
  Op,
  Section,
} from "@/lib/types";
import ShareButton from "./ShareButton";

type Tab = "shared" | "people" | "money" | "plan";

const TABS: { id: Tab; label: string; Icon: LucideIcon; sub: string }[] = [
  { id: "shared", label: "공유 준비물", Icon: Tent, sub: "함께 쓰는 짐 · 담당" },
  { id: "people", label: "사람별 정리", Icon: Users, sub: "누가 뭘 가져오나" },
  { id: "money", label: "지출 정산", Icon: Wallet, sub: "쓴 돈 · 합계" },
  { id: "plan", label: "여행 일정", Icon: CalendarDays, sub: "Day별 일정" },
];

const CATEGORY_ORDER = [
  "취사·식사",
  "위생",
  "상비약",
  "전자·전기",
  "잡화",
  "기타",
];

const won = (n: number) => n.toLocaleString("ko-KR");

// minutes since 00:00 for sorting; blank/invalid times sort to the end
const timeKey = (t: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec((t || "").trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : Infinity;
};

type Flash = (msg: string, undo: () => void) => void;

function rgba(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

export default function AppShell({ initial }: { initial: ListState }) {
  const [state, setState] = useState<ListState>(initial);
  const [tab, setTab] = useState<Tab>("shared");
  const [toast, setToast] = useState<{ msg: string; undo: () => void } | null>(
    null
  );
  const pauseRef = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flash = useCallback<Flash>((msg, undo) => {
    setToast({ msg, undo });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 6000);
  }, []);

  const send = useCallback((op: Op) => {
    setState((prev) => applyOp(prev, op));
    fetch("/api/list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(op),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((s: ListState | null) => {
        if (s && !pauseRef.current) setState(s);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const tick = () => {
      if (pauseRef.current || document.hidden) return;
      fetch("/api/list", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((s: ListState | null) => {
          if (s && !pauseRef.current) setState(s);
        })
        .catch(() => {});
    };
    const id = setInterval(tick, 4000);
    return () => clearInterval(id);
  }, []);

  const setPause = (v: boolean) => (pauseRef.current = v);
  const active = TABS.find((t) => t.id === tab)!;
  const ActiveIcon = active.Icon;

  return (
    <div className="app">
      {/* ---- left nav (desktop) ---- */}
      <aside className="lnb">
        <div className="brand">
          <span className="brand__mark">
            <MountainSnow size={22} strokeWidth={2} />
          </span>
          <span>
            <span className="brand__title">몽골 여행</span>
            <span className="brand__sub">준비물 체크리스트</span>
          </span>
        </div>

        <nav className="nav">
          {TABS.map((t) => (
            <button
              key={t.id}
              className="nav__item"
              data-active={tab === t.id}
              onClick={() => setTab(t.id)}
            >
              <span className="nav__ico">
                <t.Icon size={19} strokeWidth={2} />
              </span>
              <span className="nav__label">
                {t.label}
                <span className="nav__sub">{t.sub}</span>
              </span>
            </button>
          ))}
        </nav>

        <div className="lnb__foot">
          <div className="crew-mini">
            {state.members.map((m, i) => (
              <span
                key={m}
                className="crew-mini__dot"
                title={m}
                style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
              >
                {m.slice(0, 1)}
              </span>
            ))}
          </div>
          <div className="lnb__share">
            <ShareButton />
          </div>
        </div>
      </aside>

      {/* ---- content ---- */}
      <main className="content">
        <div className="banner banner--photo">
          <div className="banner__txt">
            <span className="banner__eyebrow">
              <ActiveIcon size={14} strokeWidth={2.2} /> {active.sub}
            </span>
            <h1 className="banner__title">{active.label}</h1>
          </div>
        </div>

        <div className="body body--wide">
          {tab === "shared" && (
            <ListView
              key="shared"
              section="shared"
              items={state.shared}
              members={state.members}
              send={send}
              setPause={setPause}
              flash={flash}
            />
          )}
          {tab === "plan" && (
            <ItineraryView
              days={state.itinerary ?? []}
              send={send}
              setPause={setPause}
              flash={flash}
            />
          )}
          {tab === "people" && <PeopleView state={state} send={send} />}
          {tab === "money" && (
            <ExpensesView
              state={state}
              send={send}
              setPause={setPause}
              flash={flash}
            />
          )}
        </div>
      </main>

      {/* ---- bottom nav (mobile) · icons only ---- */}
      <nav className="mnav">
        {TABS.map((t) => (
          <button
            key={t.id}
            className="mnav__item"
            data-active={tab === t.id}
            onClick={() => setTab(t.id)}
            aria-label={t.label}
            title={t.label}
          >
            <span className="mnav__ico">
              <t.Icon size={23} strokeWidth={2} />
            </span>
          </button>
        ))}
      </nav>

      {toast && (
        <div className="toast" role="status">
          <span>{toast.msg}</span>
          <button
            className="toast__undo"
            onClick={() => {
              toast.undo();
              setToast(null);
            }}
          >
            <RotateCcw size={14} strokeWidth={2.4} />
            실행취소
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------- category picker ---------------- */
function CategoryPicker({
  value,
  onPick,
}: {
  value: string;
  onPick: (c: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);
  return (
    <div className="cat-pick" ref={ref}>
      <button
        type="button"
        className="cat-pick__btn"
        onClick={() => setOpen((v) => !v)}
      >
        {value}
        <ChevronDown size={14} strokeWidth={2.2} />
      </button>
      {open && (
        <div className="assign-menu cat-menu">
          {CATEGORY_ORDER.map((c) => (
            <button
              key={c}
              className="assign-menu__item"
              data-on={c === value}
              onClick={() => {
                onPick(c);
                setOpen(false);
              }}
            >
              {c}
              {c === value && (
                <span className="assign-menu__check">
                  <Check size={15} strokeWidth={2.8} />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- list view (shared) ---------------- */
function ListView({
  section,
  items,
  members,
  send,
  setPause,
  flash,
}: {
  section: Section;
  items: Item[];
  members: string[];
  send: (op: Op) => void;
  setPause: (v: boolean) => void;
  flash: Flash;
}) {
  const [draft, setDraft] = useState("");
  const [cat, setCat] = useState("기타");
  const done = items.filter((i) => i.done).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;

  // group by category (in a fixed order + any extras), done sorted to bottom
  const cats = [
    ...new Set([...CATEGORY_ORDER, ...items.map((i) => i.category || "기타")]),
  ];
  const groups = cats
    .map((c) => ({
      cat: c,
      list: items
        .filter((i) => (i.category || "기타") === c)
        .sort((a, b) => Number(a.done) - Number(b.done)),
    }))
    .filter((g) => g.list.length);

  const add = () => {
    const n = draft.trim();
    if (!n) return;
    send({ type: "add_item", section, name: n, category: cat });
    setDraft("");
  };

  return (
    <section className="view stagger">
      <div className="view__bar">
        <span className="view__count">
          {done} / {items.length} 완료
        </span>
        <div className="progress">
          <div
            className={`progress__bar progress__bar--${section}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="add-item add-item--top">
        <CategoryPicker value={cat} onPick={setCat} />
        <input
          value={draft}
          placeholder="공유 준비물 추가…"
          onFocus={() => setPause(true)}
          onBlur={() => setPause(false)}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") add();
          }}
        />
        <button onClick={add}>
          <Plus size={17} strokeWidth={2.4} />
          추가
        </button>
      </div>

      {groups.map((g) => (
        <div className="cat" key={g.cat}>
          <div className="cat__head">
            <span className="cat__title">{g.cat}</span>
            <span className="cat__count">
              {g.list.filter((i) => i.done).length}/{g.list.length}
            </span>
          </div>
          <ul className="items">
            {g.list.map((it) => (
              <ItemRow
                key={it.id}
                section={section}
                item={it}
                members={members}
                send={send}
                setPause={setPause}
                flash={flash}
              />
            ))}
          </ul>
        </div>
      ))}
      {items.length === 0 && (
        <div className="empty">아직 항목이 없어요. 위에서 추가하세요.</div>
      )}
    </section>
  );
}

/* ---------------- one item ---------------- */
function ItemRow({
  section,
  item,
  members,
  send,
  setPause,
  flash,
}: {
  section: Section;
  item: Item;
  members: string[];
  send: (op: Op) => void;
  setPause: (v: boolean) => void;
  flash: Flash;
}) {
  const [editing, setEditing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const isShared = section === "shared";

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [menuOpen]);

  const commitRename = (val: string) => {
    setEditing(false);
    setPause(false);
    const v = val.trim();
    if (v && v !== item.name)
      send({ type: "rename_item", section, id: item.id, name: v });
  };

  return (
    <li className="item" data-done={item.done}>
      <div className="item__main">
        <div className="item__top">
          <button
            className={`check ${isShared ? "check--shared" : ""}`}
            data-done={item.done}
            aria-label={item.done ? "완료 해제" : "완료 표시"}
            onClick={() => send({ type: "toggle_item", section, id: item.id })}
          >
            <Check size={14} strokeWidth={3.2} />
          </button>
          {editing ? (
            <input
              className="item__name"
              defaultValue={item.name}
              autoFocus
              onBlur={(e) => commitRename(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                if (e.key === "Escape") {
                  setEditing(false);
                  setPause(false);
                }
              }}
            />
          ) : (
            <span
              className="item__name"
              title="더블클릭해서 이름 수정"
              onDoubleClick={() => {
                setEditing(true);
                setPause(true);
              }}
            >
              {item.name}
            </span>
          )}
          <button
            className="item__del"
            title="항목 삭제"
            aria-label="항목 삭제"
            onClick={() => {
              send({ type: "remove_item", section, id: item.id });
              flash("항목 삭제됨", () =>
                send({ type: "restore_item", section, item })
              );
            }}
          >
            <Trash2 size={16} strokeWidth={2} />
          </button>
        </div>

        {isShared && (
          <div className="assignees">
            {item.assignees.map((a) => {
              const c = memberColor(a, members);
              return (
                <span
                  className="assignee"
                  key={a}
                  style={{
                    background: rgba(c, 0.13),
                    color: c,
                    borderColor: rgba(c, 0.42),
                  }}
                >
                  <span
                    className="assignee__dot"
                    style={{ background: c }}
                  />
                  {a}
                  <button
                    className="assignee__x"
                    title={`${a} 담당 해제`}
                    onClick={() =>
                      send({ type: "remove_assignee", id: item.id, member: a })
                    }
                  >
                    <X size={13} strokeWidth={2.6} />
                  </button>
                </span>
              );
            })}
            {item.assignees.length === 0 && (
              <span className="assignee--empty">담당 미정</span>
            )}

            <div className="assign-add" ref={menuRef}>
              <button
                className="assign-add__btn"
                onClick={() => setMenuOpen((v) => !v)}
              >
                <Plus size={14} strokeWidth={2.4} /> 담당
              </button>
              {menuOpen && (
                <div className="assign-menu">
                  {members.map((m) => {
                    const on = item.assignees.includes(m);
                    const c = memberColor(m, members);
                    return (
                      <button
                        key={m}
                        className="assign-menu__item"
                        data-on={on}
                        onClick={() =>
                          send({
                            type: on ? "remove_assignee" : "add_assignee",
                            id: item.id,
                            member: m,
                          })
                        }
                      >
                        <span
                          className="assign-menu__dot"
                          style={{ background: c }}
                        />
                        {m}
                        {on && (
                          <span className="assign-menu__check">
                            <Check size={15} strokeWidth={2.8} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </li>
  );
}

/* ---------------- people view ---------------- */
function PeopleView({
  state,
  send,
}: {
  state: ListState;
  send: (op: Op) => void;
}) {
  const unassigned = state.shared.filter((it) => it.assignees.length === 0);

  return (
    <div className="people stagger">
      {state.members.map((m, i) => {
        const items = state.shared.filter((it) => it.assignees.includes(m));
        const done = items.filter((it) => it.done).length;
        return (
          <div className="person" key={m}>
            <div className="person__head">
              <span
                className="person__avatar"
                style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
              >
                {m.slice(0, 1)}
              </span>
              <div>
                <div className="person__name">{m}</div>
                <div className="person__meta">
                  담당 {items.length}개 · 완료 {done}
                </div>
              </div>
            </div>
            {items.length === 0 ? (
              <div className="person__empty">담당한 공유 준비물이 없어요.</div>
            ) : (
              <ul className="person__list">
                {items.map((it) => (
                  <li
                    className="person__item"
                    data-done={it.done}
                    key={it.id}
                    role="button"
                    onClick={() =>
                      send({ type: "toggle_item", section: "shared", id: it.id })
                    }
                  >
                    <span className="dot-list" />
                    {it.name}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}

      {unassigned.length > 0 && (
        <div className="person person--unassigned">
          <div className="person__head">
            <span className="person__avatar">
              <HelpCircle size={22} strokeWidth={2} />
            </span>
            <div>
              <div className="person__name">담당 미정</div>
              <div className="person__meta">담당자가 없는 공유 준비물</div>
            </div>
          </div>
          <ul className="person__list">
            {unassigned.map((it) => (
              <li className="person__item" data-done={it.done} key={it.id}>
                <span className="dot-list" />
                {it.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ---------------- expenses / settlement ---------------- */
function Participants({
  exp,
  members,
  send,
}: {
  exp: Expense;
  members: string[];
  send: (op: Op) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const all = exp.participants.length === 0;

  return (
    <div className="exp-parts">
      <span className="exp-parts__label">대상</span>
      {all && <span className="part-all">전체</span>}
      {exp.participants.map((m) => {
        const c = memberColor(m, members);
        return (
          <span
            className="assignee"
            key={m}
            style={{
              background: rgba(c, 0.13),
              color: c,
              borderColor: rgba(c, 0.42),
            }}
          >
            <span className="assignee__dot" style={{ background: c }} />
            {m}
            <button
              className="assignee__x"
              title={`${m} 제외`}
              onClick={() =>
                send({ type: "remove_participant", id: exp.id, member: m })
              }
            >
              <X size={13} strokeWidth={2.6} />
            </button>
          </span>
        );
      })}
      <div className="assign-add" ref={ref}>
        <button className="assign-add__btn" onClick={() => setOpen((v) => !v)}>
          <Plus size={14} strokeWidth={2.4} /> 대상
        </button>
        {open && (
          <div className="assign-menu">
            {members.map((m) => {
              const on = exp.participants.includes(m);
              const c = memberColor(m, members);
              return (
                <button
                  key={m}
                  className="assign-menu__item"
                  data-on={on}
                  onClick={() =>
                    send({
                      type: on ? "remove_participant" : "add_participant",
                      id: exp.id,
                      member: m,
                    })
                  }
                >
                  <span className="assign-menu__dot" style={{ background: c }} />
                  {m}
                  {on && (
                    <span className="assign-menu__check">
                      <Check size={15} strokeWidth={2.8} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const CURRENCIES: { code: Currency; label: string; symbol: string }[] = [
  { code: "MNT", label: "투그릭", symbol: "₮" },
  { code: "USD", label: "달러", symbol: "$" },
  { code: "KRW", label: "원", symbol: "원" },
];
const curInfo = (c: Currency) =>
  CURRENCIES.find((x) => x.code === c) ?? CURRENCIES[0];

function fmtAmount(amount: number, currency: Currency) {
  const n = won(amount);
  if (currency === "USD") return `$${n}`;
  if (currency === "KRW") return `${n}원`;
  return `₮${n}`;
}

type Rates = { usdKrw: number; mntKrw: number; updated: number };

function toKRW(amount: number, currency: Currency, r: Rates) {
  if (currency === "KRW") return amount;
  if (currency === "USD") return amount * r.usdKrw;
  return amount * r.mntKrw;
}

function useRates(): Rates {
  const [rates, setRates] = useState<Rates>({
    usdKrw: 1380,
    mntKrw: 0.4,
    updated: 0,
  });
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/rates")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (alive && d && d.usdKrw)
            setRates({ usdKrw: d.usdKrw, mntKrw: d.mntKrw, updated: d.updated });
        })
        .catch(() => {});
    load();
    const id = setInterval(load, 300000); // refresh every 5 min
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);
  return rates;
}

function CurrencyPicker({
  value,
  onPick,
}: {
  value: Currency;
  onPick: (c: Currency) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);
  const info = curInfo(value);
  return (
    <div className="cur-pick" ref={ref}>
      <button
        type="button"
        className="cur-pick__btn"
        onClick={() => setOpen((v) => !v)}
        title="결제 통화"
      >
        {info.symbol}
        <ChevronDown size={13} strokeWidth={2.2} />
      </button>
      {open && (
        <div className="assign-menu cur-menu">
          {CURRENCIES.map((c) => (
            <button
              key={c.code}
              className="assign-menu__item"
              data-on={c.code === value}
              onClick={() => {
                onPick(c.code);
                setOpen(false);
              }}
            >
              <span className="cur-sym">{c.symbol}</span>
              {c.label}
              {c.code === value && (
                <span className="assign-menu__check">
                  <Check size={15} strokeWidth={2.8} />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ExpensesView({
  state,
  send,
  setPause,
  flash,
}: {
  state: ListState;
  send: (op: Op) => void;
  setPause: (v: boolean) => void;
  flash: Flash;
}) {
  const expenses = state.expenses ?? [];
  const members = state.members;
  const rates = useRates();

  // per-currency subtotals + total converted to KRW
  const byCur: Record<Currency, number> = { MNT: 0, USD: 0, KRW: 0 };
  let totalKRW = 0;
  for (const e of expenses) {
    byCur[e.currency] = (byCur[e.currency] ?? 0) + e.amount;
    totalKRW += toKRW(e.amount, e.currency, rates);
  }

  // each person's share (KRW) — split every expense among participants (or everyone)
  const owed: Record<string, number> = Object.fromEntries(
    members.map((m) => [m, 0])
  );
  for (const e of expenses) {
    const group = e.participants.length ? e.participants : members;
    if (group.length === 0) continue;
    const shareKRW = toKRW(e.amount, e.currency, rates) / group.length;
    for (const m of group) if (m in owed) owed[m] += shareKRW;
  }

  return (
    <div className="exp stagger">
      <div className="exp-summary">
        <div className="exp-summary__main">
          <span className="exp-summary__label">총 지출 · 원화 환산</span>
          <span className="exp-summary__total">{won(Math.round(totalKRW))}원</span>
          <span className="exp-summary__sub">
            {byCur.MNT > 0 && <span>₮{won(byCur.MNT)}</span>}
            {byCur.USD > 0 && <span>${won(byCur.USD)}</span>}
            {byCur.KRW > 0 && <span>{won(byCur.KRW)}원</span>}
            {expenses.length === 0 && <span>내역 없음</span>}
          </span>
        </div>
        <div className="exp-summary__stats">
          <div className="exp-stat">
            <span>{expenses.length}건</span>
            <small>지출 건수</small>
          </div>
          <div className="exp-rate">
            <small>실시간 환율</small>
            <span>$1 = {won(Math.round(rates.usdKrw))}원</span>
            <span>₮1 = {rates.mntKrw.toFixed(2)}원</span>
          </div>
        </div>
      </div>

      <ExpenseAdd send={send} setPause={setPause} />

      <div className="exp-owed">
        <span className="exp-owed__title">각자 부담 · 원화 환산 (대상 기준)</span>
        <div className="exp-payers">
          {members.map((m, i) => (
            <span
              className="exp-payer"
              key={m}
              style={{ borderColor: rgba(AVATAR_COLORS[i], 0.4) }}
            >
              <span
                className="dot-sig"
                style={{ background: AVATAR_COLORS[i] }}
              />
              {m}
              <b>{won(Math.round(owed[m] ?? 0))}원</b>
            </span>
          ))}
        </div>
      </div>

      <div className="exp-list">
        {expenses.map((e) => (
          <ExpenseRow
            key={e.id}
            exp={e}
            members={members}
            rates={rates}
            send={send}
            setPause={setPause}
            flash={flash}
          />
        ))}
        {expenses.length === 0 && (
          <div className="empty">아직 지출 내역이 없어요. 위에서 추가하세요.</div>
        )}
      </div>
    </div>
  );
}

function ExpenseRow({
  exp,
  members,
  rates,
  send,
  setPause,
  flash,
}: {
  exp: Expense;
  members: string[];
  rates: Rates;
  send: (op: Op) => void;
  setPause: (v: boolean) => void;
  flash: Flash;
}) {
  const [editDesc, setEditDesc] = useState(false);
  const [editAmt, setEditAmt] = useState(false);

  return (
    <div className="exp-row">
      <div className="exp-row__line">
        {editDesc ? (
          <input
            className="exp-row__desc exp-edit"
            defaultValue={exp.desc}
            autoFocus
            onFocus={() => setPause(true)}
            onBlur={(e) => {
              setEditDesc(false);
              setPause(false);
              send({ type: "update_expense", id: exp.id, desc: e.target.value });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            }}
          />
        ) : (
          <span
            className="exp-row__desc"
            title="더블클릭 수정"
            onDoubleClick={() => setEditDesc(true)}
          >
            {exp.desc || <i className="muted">내역 없음</i>}
          </span>
        )}

        <CurrencyPicker
          value={exp.currency}
          onPick={(c) =>
            send({ type: "set_expense_currency", id: exp.id, currency: c })
          }
        />

        <div className="exp-amt">
          {editAmt ? (
            <input
              className="exp-row__amount exp-edit exp-edit--num"
              defaultValue={String(exp.amount)}
              inputMode="numeric"
              autoFocus
              onFocus={() => setPause(true)}
              onBlur={(e) => {
                setEditAmt(false);
                setPause(false);
                const v = Number(e.target.value.replace(/[^0-9]/g, "")) || 0;
                send({ type: "update_expense", id: exp.id, amount: v });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              }}
            />
          ) : (
            <span
              className="exp-row__amount"
              title="더블클릭 수정"
              onDoubleClick={() => setEditAmt(true)}
            >
              {fmtAmount(exp.amount, exp.currency)}
            </span>
          )}
          {exp.currency !== "KRW" && (
            <span className="exp-amt__krw">
              ≈ {won(Math.round(toKRW(exp.amount, exp.currency, rates)))}원
            </span>
          )}
        </div>

        <button
          className="exp-row__del"
          aria-label="지출 삭제"
          onClick={() => {
            send({ type: "remove_expense", id: exp.id });
            flash("지출 삭제됨", () =>
              send({ type: "restore_expense", expense: exp })
            );
          }}
        >
          <Trash2 size={15} strokeWidth={2} />
        </button>
      </div>

      <Participants exp={exp} members={members} send={send} />
    </div>
  );
}

function ExpenseAdd({
  send,
  setPause,
}: {
  send: (op: Op) => void;
  setPause: (v: boolean) => void;
}) {
  const [desc, setDesc] = useState("");
  const [amt, setAmt] = useState("");
  const [cur, setCur] = useState<Currency>("MNT");

  const add = () => {
    const amount = Number(amt.replace(/[^0-9]/g, "")) || 0;
    if (!desc.trim() && !amount) return;
    send({ type: "add_expense", desc, amount, currency: cur, participants: [] });
    setDesc("");
    setAmt("");
  };

  return (
    <div className="exp-add">
      <input
        className="exp-add__desc"
        placeholder="내역 (예: 주유비, 마트 장보기)"
        value={desc}
        onFocus={() => setPause(true)}
        onBlur={() => setPause(false)}
        onChange={(e) => setDesc(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") add();
        }}
      />
      <CurrencyPicker value={cur} onPick={setCur} />
      <input
        className="exp-add__amount"
        placeholder="금액"
        inputMode="numeric"
        value={amt}
        onFocus={() => setPause(true)}
        onBlur={() => setPause(false)}
        onChange={(e) => setAmt(e.target.value.replace(/[^0-9]/g, ""))}
        onKeyDown={(e) => {
          if (e.key === "Enter") add();
        }}
      />
      <button className="exp-add__btn" onClick={add}>
        <Plus size={16} strokeWidth={2.4} />
        추가
      </button>
    </div>
  );
}

/* ---------------- itinerary / 여행 일정 ---------------- */
function ItineraryView({
  days,
  send,
  setPause,
  flash,
}: {
  days: ItineraryDay[];
  send: (op: Op) => void;
  setPause: (v: boolean) => void;
  flash: Flash;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const updateEdges = useCallback(() => {
    const t = trackRef.current;
    if (!t) return;
    setAtStart(t.scrollLeft <= 2);
    setAtEnd(t.scrollLeft + t.clientWidth >= t.scrollWidth - 2);
  }, []);

  useEffect(() => {
    updateEdges();
    const t = trackRef.current;
    if (!t) return;
    // NOTE: no vertical-wheel→horizontal hijack — it blocked page scroll over the track.
    // Horizontal move = arrows / trackpad / click-drag. Vertical wheel scrolls the page.
    t.addEventListener("scroll", updateEdges, { passive: true });
    return () => t.removeEventListener("scroll", updateEdges);
  }, [updateEdges, days.length]);

  const step = (dir: number) => {
    const t = trackRef.current;
    if (!t) return;
    const card = t.querySelector<HTMLElement>(".day, .plan-add-slide");
    const amount = (card?.offsetWidth ?? t.clientWidth * 0.8) + 16;
    t.scrollBy({ left: dir * amount, behavior: "smooth" });
  };

  // click-drag to scroll sideways (mouse users, no trackpad)
  const drag = useRef({ active: false, startX: 0, startLeft: 0, moved: false });
  const onPointerDown = (e: React.PointerEvent) => {
    const t = trackRef.current;
    if (!t) return;
    // don't hijack interactive targets (inputs, buttons, menus, editable text)
    if (
      (e.target as HTMLElement).closest(
        "input, textarea, button, [contenteditable='true'], .assign-menu, .cur-menu"
      )
    )
      return;
    drag.current = {
      active: true,
      startX: e.clientX,
      startLeft: t.scrollLeft,
      moved: false,
    };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const t = trackRef.current;
    if (!t || !drag.current.active) return;
    const dx = e.clientX - drag.current.startX;
    if (Math.abs(dx) > 4) {
      drag.current.moved = true;
      t.style.scrollSnapType = "none"; // free drag, snap back on release
    }
    if (drag.current.moved) t.scrollLeft = drag.current.startLeft - dx;
  };
  const endDrag = () => {
    const t = trackRef.current;
    if (t && drag.current.moved) t.style.scrollSnapType = "";
    drag.current.active = false;
  };
  const onClickCapture = (e: React.MouseEvent) => {
    // swallow the click that ends a drag so it doesn't toggle/edit
    if (drag.current.moved) {
      e.stopPropagation();
      e.preventDefault();
      drag.current.moved = false;
    }
  };

  return (
    <div className="plan stagger">
      <div className="plan-carousel" data-start={atStart} data-end={atEnd}>
        <button
          className="plan-nav plan-nav--prev"
          data-hidden={atStart}
          aria-label="이전 날"
          onClick={() => step(-1)}
        >
          <ChevronLeft size={20} strokeWidth={2.4} />
        </button>
        <button
          className="plan-nav plan-nav--next"
          data-hidden={atEnd}
          aria-label="다음 날"
          onClick={() => step(1)}
        >
          <ChevronRight size={20} strokeWidth={2.4} />
        </button>
        <div
          className="plan-track"
          ref={trackRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerLeave={endDrag}
          onClickCapture={onClickCapture}
        >
          {days.map((d, i) => (
            <DayCard
              key={d.id}
              day={d}
              index={i}
              send={send}
              setPause={setPause}
              flash={flash}
            />
          ))}
          {/* trailing slide: appears when you swipe past the last day */}
          <div className="plan-add-slide">
            <button
              className="plan-add-day"
              onClick={() => send({ type: "add_day", title: "" })}
            >
              <Plus size={16} strokeWidth={2.4} />
              Day 추가
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DayCard({
  day,
  index,
  send,
  setPause,
  flash,
}: {
  day: ItineraryDay;
  index: number;
  send: (op: Op) => void;
  setPause: (v: boolean) => void;
  flash: Flash;
}) {
  const [editTitle, setEditTitle] = useState(false);
  const [time, setTime] = useState("");
  const [text, setText] = useState("");

  const addEntry = () => {
    if (!text.trim() && !time.trim()) return;
    send({ type: "add_entry", dayId: day.id, time, text });
    setTime("");
    setText("");
  };

  return (
    <div className="day">
      <div className="day__head">
        <span className="day__badge">{index + 1}</span>
        {editTitle ? (
          <input
            className="day__title day__title-edit"
            defaultValue={day.title}
            autoFocus
            onFocus={() => setPause(true)}
            onBlur={(e) => {
              setEditTitle(false);
              setPause(false);
              send({ type: "rename_day", id: day.id, title: e.target.value });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            }}
          />
        ) : (
          <h3
            className="day__title"
            title="더블클릭해서 수정"
            onDoubleClick={() => setEditTitle(true)}
          >
            {day.title}
          </h3>
        )}
        <button
          className="day__del"
          aria-label="Day 삭제"
          onClick={() => {
            send({ type: "remove_day", id: day.id });
            flash("일정(Day) 삭제됨", () =>
              send({ type: "restore_day", day, index })
            );
          }}
        >
          <Trash2 size={15} strokeWidth={2} />
        </button>
      </div>

      <div className="day-body">
        <section className="day-sec">
          <div className="day-sec__label">
            <ListChecks size={14} strokeWidth={2} /> 일정
          </div>
          <div className="entry-add entry-add--top">
            <input
              className="entry-add__time"
              type="time"
              aria-label="시간"
              value={time}
              onFocus={() => setPause(true)}
              onBlur={() => setPause(false)}
              onChange={(e) => setTime(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addEntry();
              }}
            />
            <input
              className="entry-add__text"
              placeholder="일정 내용 (예: 게르 캠프 도착)"
              value={text}
              onFocus={() => setPause(true)}
              onBlur={() => setPause(false)}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addEntry();
              }}
            />
            <button className="entry-add__btn" onClick={addEntry}>
              <Plus size={16} strokeWidth={2.4} />
            </button>
          </div>

          <ul className="day__entries">
            {[...day.entries]
              .sort((a, b) => timeKey(a.time) - timeKey(b.time))
              .map((e) => (
                <EntryRow
                  key={e.id}
                  dayId={day.id}
                  entry={e}
                  send={send}
                  setPause={setPause}
                />
              ))}
            {day.entries.length === 0 && (
              <li className="day__empty">위에서 일정을 추가하세요.</li>
            )}
          </ul>
        </section>

        <DayMeta
          label="숙소"
          Icon={BedDouble}
          value={day.lodging}
          placeholder="숙소 추가"
          onSave={(v) => send({ type: "update_day", id: day.id, lodging: v })}
          setPause={setPause}
        />
        <DayMeta
          label="식사"
          Icon={Utensils}
          value={day.meals}
          placeholder="식사 추가"
          onSave={(v) => send({ type: "update_day", id: day.id, meals: v })}
          setPause={setPause}
        />
      </div>
    </div>
  );
}

function DayMeta({
  label,
  Icon,
  value,
  placeholder,
  onSave,
  setPause,
}: {
  label: string;
  Icon: LucideIcon;
  value: string;
  placeholder: string;
  onSave: (v: string) => void;
  setPause: (v: boolean) => void;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <section className="day-sec">
      <div className="day-sec__label">
        <Icon size={14} strokeWidth={2} /> {label}
      </div>
      {editing ? (
        <input
          className="day-sec__edit"
          defaultValue={value}
          autoFocus
          onFocus={() => setPause(true)}
          onBlur={(e) => {
            setEditing(false);
            setPause(false);
            onSave(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
        />
      ) : (
        <div
          className="day-sec__val"
          title="더블클릭해서 수정"
          onDoubleClick={() => setEditing(true)}
        >
          {value || <span className="muted">{placeholder}</span>}
        </div>
      )}
    </section>
  );
}

function EntryRow({
  dayId,
  entry,
  send,
  setPause,
}: {
  dayId: string;
  entry: ItineraryEntry;
  send: (op: Op) => void;
  setPause: (v: boolean) => void;
}) {
  const [editTime, setEditTime] = useState(false);
  const [editText, setEditText] = useState(false);

  return (
    <li className="entry">
      <span className="entry__rail" />
      {editTime ? (
        <input
          className="entry__time entry__edit"
          type="time"
          aria-label="시간"
          defaultValue={entry.time}
          autoFocus
          onFocus={() => setPause(true)}
          onBlur={(e) => {
            setEditTime(false);
            setPause(false);
            send({ type: "update_entry", dayId, id: entry.id, time: e.target.value });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
        />
      ) : (
        <span
          className="entry__time"
          title="더블클릭 수정"
          onDoubleClick={() => setEditTime(true)}
        >
          {entry.time || <Clock size={13} strokeWidth={2} />}
        </span>
      )}
      {editText ? (
        <input
          className="entry__text entry__edit"
          defaultValue={entry.text}
          autoFocus
          onFocus={() => setPause(true)}
          onBlur={(e) => {
            setEditText(false);
            setPause(false);
            send({ type: "update_entry", dayId, id: entry.id, text: e.target.value });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
        />
      ) : (
        <span
          className="entry__text"
          title="더블클릭 수정"
          onDoubleClick={() => setEditText(true)}
        >
          {entry.text || <i className="muted">내용 없음</i>}
        </span>
      )}
      <button
        className="entry__del"
        aria-label="일정 삭제"
        onClick={() => send({ type: "remove_entry", dayId, id: entry.id })}
      >
        <X size={14} strokeWidth={2.4} />
      </button>
    </li>
  );
}
