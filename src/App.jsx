import { useState, useEffect, useRef, useCallback } from "react";

// ─── THEME ───────────────────────────────────────────────────────────────────
const T = {
  bg: "#070710", panel: "#0e0e1a", card: "#12121f", border: "#1c1c30",
  accent: "#00e5ff", accent2: "#a855f7", accent3: "#f59e0b", accent4: "#10b981",
  red: "#ef4444", text: "#e2e8f0", muted: "#4a5568", dim: "#2d3748",
  grad: "linear-gradient(135deg,#00e5ff,#a855f7)",
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

// ─── SHARED UI ────────────────────────────────────────────────────────────────
function Badge({ color = T.accent, children }) {
  return (
    <span style={{ background: color + "22", border: `1px solid ${color}`, color, borderRadius: 6, padding: "2px 8px", fontSize: 10, fontFamily: "monospace", fontWeight: 700, letterSpacing: 1 }}>
      {children}
    </span>
  );
}

function Btn({ onClick, color = T.accent, disabled, children, sm }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      background: disabled ? T.dim : color + "22", border: `1.5px solid ${disabled ? T.border : color}`,
      borderRadius: 8, padding: sm ? "5px 12px" : "8px 18px", color: disabled ? T.muted : color,
      fontWeight: 700, fontSize: sm ? 11 : 13, cursor: disabled ? "not-allowed" : "pointer",
      fontFamily: "monospace", transition: "all .2s", letterSpacing: .5,
    }}>{children}</button>
  );
}

function Input({ value, onChange, placeholder, onEnter, type = "text" }) {
  return (
    <input value={value} onChange={e => onChange(e.target.value)}
      onKeyDown={e => e.key === "Enter" && onEnter && onEnter()}
      placeholder={placeholder} type={type}
      style={{
        background: "#05050e", border: `1.5px solid ${T.border}`, borderRadius: 8,
        padding: "8px 14px", color: T.text, fontSize: 14, fontFamily: "monospace",
        outline: "none", width: "100%", boxSizing: "border-box",
      }} />
  );
}

function CodePanel({ code, highlight = -1 }) {
  const lines = code.trim().split("\n");
  return (
    <div style={{ background: "#03030a", borderRadius: 10, padding: "12px 14px", fontFamily: "monospace", fontSize: 12, lineHeight: 1.9, border: `1px solid ${T.border}`, overflowX: "auto" }}>
      {lines.map((ln, i) => (
        <div key={i} style={{
          display: "flex", gap: 12,
          background: highlight === i ? "#00e5ff11" : "transparent",
          borderLeft: `3px solid ${highlight === i ? T.accent : "transparent"}`,
          paddingLeft: 6, borderRadius: 3, transition: "all .2s",
        }}>
          <span style={{ color: T.dim, minWidth: 18, textAlign: "right", userSelect: "none" }}>{i + 1}</span>
          <span style={{ color: highlight === i ? T.accent : "#8899bb", whiteSpace: "pre" }}>{ln}</span>
        </div>
      ))}
    </div>
  );
}

function Log({ entries }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [entries]);
  return (
    <div ref={ref} style={{ background: "#03030a", border: `1px solid ${T.border}`, borderRadius: 10, padding: 12, maxHeight: 160, overflowY: "auto", fontFamily: "monospace", fontSize: 11 }}>
      {entries.length === 0
        ? <div style={{ color: T.muted }}>▸ Run an operation to see steps...</div>
        : entries.map((e, i) => (
          <div key={i} style={{
            color: i === entries.length - 1 ? T.accent : T.muted,
            padding: "2px 6px", borderRadius: 4,
            background: i === entries.length - 1 ? T.accent + "11" : "transparent",
            marginBottom: 2, transition: "all .2s",
          }}>▸ {e}</div>
        ))}
    </div>
  );
}

function Section({ title, badge, badgeColor, children }) {
  return (
    <div style={{ background: T.panel, border: `1px solid ${T.border}`, borderRadius: 16, padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <span style={{ fontWeight: 800, fontSize: 15, color: T.text }}>{title}</span>
        {badge && <Badge color={badgeColor || T.accent}>{badge}</Badge>}
      </div>
      {children}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 1. ARRAY VISUALIZER
// ══════════════════════════════════════════════════════════════════════════════
function ArrayViz() {
  const [arr, setArr] = useState([15, 8, 42, 23, 4, 16]);
  const [highlighted, setHighlighted] = useState({});
  const [input, setInput] = useState("");
  const [idxInput, setIdxInput] = useState("");
  const [log, setLog] = useState([]);
  const [running, setRunning] = useState(false);
  const [codeLine, setCodeLine] = useState(-1);

  const addLog = msg => setLog(p => [...p, msg]);

  const animate = async (steps) => {
    setRunning(true); setLog([]);
    for (const s of steps) {
      setHighlighted(s.hl || {});
      setCodeLine(s.cl ?? -1);
      addLog(s.msg);
      if (s.arr) setArr([...s.arr]);
      await sleep(750);
    }
    setHighlighted({}); setCodeLine(-1); setRunning(false);
  };

  const doAccess = async () => {
    const i = parseInt(idxInput);
    if (isNaN(i) || i < 0 || i >= arr.length) return;
    await animate([
      { hl: { [i]: "access" }, cl: 0, msg: `Accessing index ${i} directly (O(1))` },
      { hl: { [i]: "access" }, cl: 1, msg: `arr[${i}] = ${arr[i]} ✅` },
    ]);
    setIdxInput("");
  };

  const doInsert = async () => {
    const v = parseInt(input);
    if (isNaN(v)) return;
    const steps = [];
    steps.push({ hl: {}, cl: 0, msg: `Inserting ${v} at end` });
    const newArr = [...arr, v];
    steps.push({ arr: newArr, hl: { [newArr.length - 1]: "new" }, cl: 1, msg: `arr.append(${v}) → shift not needed at end ✅` });
    await animate(steps);
    setInput("");
  };

  const doDelete = async () => {
    const i = parseInt(idxInput);
    if (isNaN(i) || i < 0 || i >= arr.length) return;
    const steps = [];
    steps.push({ hl: { [i]: "delete" }, cl: 0, msg: `Deleting index ${i} (value ${arr[i]})` });
    for (let j = i; j < arr.length - 1; j++) {
      const shifted = [...arr.slice(0, j), arr[j + 1], ...arr.slice(j + 1)];
      steps.push({ arr: shifted.slice(0, arr.length - 1), hl: { [j]: "shift" }, cl: 2, msg: `Shifting element left: arr[${j}] = arr[${j + 1}]` });
    }
    const final = arr.filter((_, idx) => idx !== i);
    steps.push({ arr: final, hl: {}, cl: 3, msg: `Delete complete ✅` });
    await animate(steps);
    setIdxInput("");
  };

  const doSearch = async () => {
    const v = parseInt(input);
    if (isNaN(v)) return;
    const steps = [{ hl: {}, cl: 0, msg: `Linear search for ${v}` }];
    for (let i = 0; i < arr.length; i++) {
      steps.push({ hl: { [i]: arr[i] === v ? "access" : "search" }, cl: 1, msg: `arr[${i}] = ${arr[i]} ${arr[i] === v ? "== " + v + " FOUND! 🎯" : "≠ " + v + ", continue..."}` });
      if (arr[i] === v) break;
    }
    await animate(steps);
    setInput("");
  };

  const cellColor = (type) => ({ access: T.accent, new: T.accent4, delete: T.red, shift: T.accent3, search: T.accent2 }[type] || T.border);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Array" badge="O(1) access · O(n) search">
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 8 }}>
            {arr.map((v, i) => {
              const hl = highlighted[i];
              const c = cellColor(hl);
              return (
                <div key={i} style={{ textAlign: "center", animation: hl === "new" ? "popIn .4s cubic-bezier(.34,1.56,.64,1)" : "none" }}>
                  <div style={{
                    width: 48, height: 48, display: "flex", alignItems: "center", justifyContent: "center",
                    border: `2px solid ${c}`, borderRadius: 8, background: hl ? c + "22" : T.card,
                    fontSize: 16, fontWeight: 800, fontFamily: "monospace", color: hl ? c : T.text,
                    boxShadow: hl ? `0 0 12px ${c}44` : "none", transition: "all .3s",
                  }}>{v}</div>
                  <div style={{ fontSize: 9, color: T.muted, fontFamily: "monospace", marginTop: 2 }}>[{i}]</div>
                </div>
              );
            })}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
            <Input value={input} onChange={setInput} placeholder="Value" onEnter={doInsert} />
            <Input value={idxInput} onChange={setIdxInput} placeholder="Index" onEnter={doAccess} />
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <Btn onClick={doInsert} disabled={running} color={T.accent4} sm>+ Append</Btn>
            <Btn onClick={doAccess} disabled={running} color={T.accent} sm>⚡ Access[i]</Btn>
            <Btn onClick={doSearch} disabled={running} color={T.accent2} sm>🔍 Search</Btn>
            <Btn onClick={doDelete} disabled={running} color={T.red} sm>✕ Delete[i]</Btn>
          </div>
        </Section>
        <Log entries={log} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Python Code">
          <CodePanel highlight={codeLine} code={`arr = [15, 8, 42, 23, 4, 16]
value = arr[i]           # O(1) access
arr.append(value)        # O(1) insert at end
del arr[i]               # O(n) delete (shifts)
# Linear search O(n):
for i, v in enumerate(arr):
    if v == target: return i
return -1`} />
        </Section>
        <Section title="Complexity" badge="Big O">
          {[["Access", "O(1)", T.accent4], ["Search", "O(n)", T.accent2], ["Insert End", "O(1)", T.accent], ["Insert Mid", "O(n)", T.accent3], ["Delete", "O(n)", T.red]].map(([op, c, col]) => (
            <div key={op} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: `1px solid ${T.border}`, fontSize: 12, fontFamily: "monospace" }}>
              <span style={{ color: T.muted }}>{op}</span><Badge color={col}>{c}</Badge>
            </div>
          ))}
        </Section>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 2. STACK VISUALIZER
// ══════════════════════════════════════════════════════════════════════════════
function StackViz() {
  const [stack, setStack] = useState([30, 20, 10]);
  const [input, setInput] = useState("");
  const [log, setLog] = useState([]);
  const [running, setRunning] = useState(false);
  const [highlighted, setHighlighted] = useState(null);
  const [codeLine, setCodeLine] = useState(-1);
  const [newTop, setNewTop] = useState(false);
  const [poppingTop, setPoppingTop] = useState(false);

  const addLog = msg => setLog(p => [...p, msg]);

  const doPush = async () => {
    const v = parseInt(input); if (isNaN(v)) return;
    setRunning(true); setLog([]);
    addLog(`push(${v}): Adding to top of stack`);
    setCodeLine(1);
    await sleep(600);
    setStack(p => [...p, v]);
    setNewTop(true);
    setCodeLine(2);
    addLog(`stack.append(${v}) ✅ — top is now ${v}`);
    await sleep(700);
    setNewTop(false); setCodeLine(-1); setRunning(false); setInput("");
  };

  const doPop = async () => {
    if (stack.length === 0) return;
    setRunning(true); setLog([]);
    const top = stack[stack.length - 1];
    addLog(`pop(): Removing top element ${top}`);
    setCodeLine(5); setHighlighted(stack.length - 1);
    await sleep(600);
    setPoppingTop(true);
    setCodeLine(6);
    addLog(`Returned ${top} ✅ — stack size now ${stack.length - 1}`);
    await sleep(500);
    setStack(p => p.slice(0, -1));
    setPoppingTop(false); setHighlighted(null); setCodeLine(-1); setRunning(false);
  };

  const doPeek = async () => {
    if (stack.length === 0) return;
    setRunning(true); setLog([]);
    const top = stack[stack.length - 1];
    setHighlighted(stack.length - 1); setCodeLine(9);
    addLog(`peek(): Looking at top → ${top} (not removed)`);
    await sleep(1000);
    addLog(`Returns ${top} without modifying stack ✅`);
    await sleep(600);
    setHighlighted(null); setCodeLine(-1); setRunning(false);
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Stack" badge="LIFO — Last In First Out">
          <div style={{ display: "flex", gap: 16, alignItems: "flex-end" }}>
            {/* Stack visual */}
            <div style={{ flex: 1 }}>
              {stack.length === 0 && (
                <div style={{ textAlign: "center", color: T.muted, fontFamily: "monospace", fontSize: 13, padding: "20px 0" }}>[ empty stack ]</div>
              )}
              {[...stack].reverse().map((v, ri) => {
                const i = stack.length - 1 - ri;
                const isTop = i === stack.length - 1;
                const isHL = highlighted === i;
                const isNew = isTop && newTop;
                const isPop = isTop && poppingTop;
                const col = isHL ? T.accent3 : isPop ? T.red : isNew ? T.accent4 : T.border;
                return (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 8, marginBottom: 4,
                    animation: isNew ? "slideIn .4s ease" : isPop ? "slideOut .4s ease forwards" : "none",
                  }}>
                    {isTop && <div style={{ fontSize: 10, color: T.accent, fontFamily: "monospace", minWidth: 32 }}>← TOP</div>}
                    {!isTop && <div style={{ minWidth: 32 }} />}
                    <div style={{
                      flex: 1, height: 44, display: "flex", alignItems: "center", justifyContent: "center",
                      border: `2px solid ${col}`, borderRadius: 8, background: col + "18",
                      fontSize: 18, fontWeight: 800, fontFamily: "monospace", color: isHL || isPop || isNew ? col : T.text,
                      boxShadow: isHL ? `0 0 14px ${col}44` : "none", transition: "all .3s",
                    }}>{v}</div>
                    <div style={{ fontSize: 9, color: T.muted, fontFamily: "monospace", minWidth: 24 }}>[{i}]</div>
                  </div>
                );
              })}
              {/* Base */}
              <div style={{ height: 6, background: T.border, borderRadius: 3, marginTop: 4 }} />
              <div style={{ textAlign: "center", fontSize: 10, color: T.muted, fontFamily: "monospace", marginTop: 4 }}>BASE</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <Input value={input} onChange={setInput} placeholder="Value" onEnter={doPush} />
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <Btn onClick={doPush} disabled={running} color={T.accent4} sm>↑ Push</Btn>
            <Btn onClick={doPop} disabled={running || stack.length === 0} color={T.red} sm>↓ Pop</Btn>
            <Btn onClick={doPeek} disabled={running || stack.length === 0} color={T.accent3} sm>👁 Peek</Btn>
          </div>
        </Section>
        <Log entries={log} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Python Code">
          <CodePanel highlight={codeLine} code={`stack = []

def push(value):
    stack.append(value)
    # Always adds to TOP

def pop():
    if not stack: raise IndexError
    return stack.pop()  # removes TOP

def peek():
    if not stack: raise IndexError
    return stack[-1]    # view TOP, no remove

def is_empty():
    return len(stack) == 0`} />
        </Section>
        <Section title="Real World Uses" badge="Applications">
          {["Function call stack (recursion)", "Undo/Redo in editors", "Browser back button", "Expression evaluation", "Balanced parentheses check"].map(u => (
            <div key={u} style={{ fontSize: 12, color: T.muted, padding: "3px 0", fontFamily: "monospace" }}>▸ {u}</div>
          ))}
        </Section>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 3. QUEUE VISUALIZER
// ══════════════════════════════════════════════════════════════════════════════
function QueueViz() {
  const [queue, setQueue] = useState([10, 20, 30, 40]);
  const [input, setInput] = useState("");
  const [log, setLog] = useState([]);
  const [running, setRunning] = useState(false);
  const [newBack, setNewBack] = useState(false);
  const [removingFront, setRemovingFront] = useState(false);
  const [hlFront, setHlFront] = useState(false);
  const [codeLine, setCodeLine] = useState(-1);

  const addLog = msg => setLog(p => [...p, msg]);

  const doEnqueue = async () => {
    const v = parseInt(input); if (isNaN(v)) return;
    setRunning(true); setLog([]);
    addLog(`enqueue(${v}): Adding to BACK of queue`);
    setCodeLine(2);
    await sleep(500);
    setQueue(p => [...p, v]);
    setNewBack(true);
    addLog(`${v} added at back ✅`);
    setCodeLine(3);
    await sleep(700);
    setNewBack(false); setCodeLine(-1); setRunning(false); setInput("");
  };

  const doDequeue = async () => {
    if (queue.length === 0) return;
    setRunning(true); setLog([]);
    addLog(`dequeue(): Removing from FRONT`);
    setCodeLine(6); setHlFront(true);
    await sleep(600);
    addLog(`Returning ${queue[0]} from front`);
    setRemovingFront(true); setCodeLine(7);
    await sleep(500);
    setQueue(p => p.slice(1));
    setRemovingFront(false); setHlFront(false); setCodeLine(-1); setRunning(false);
    addLog(`Removed ${queue[0]} ✅`);
  };

  const doPeek = async () => {
    if (queue.length === 0) return;
    setRunning(true); setLog([]);
    setHlFront(true); setCodeLine(10);
    addLog(`peek(): Front element is ${queue[0]} (not removed)`);
    await sleep(1000);
    setHlFront(false); setCodeLine(-1); setRunning(false);
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Queue" badge="FIFO — First In First Out">
          <div style={{ marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontFamily: "monospace", marginBottom: 4 }}>
              <span style={{ color: T.red }}>FRONT (dequeue) →</span>
              <span style={{ color: T.accent4 }}>← BACK (enqueue)</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 4, overflowX: "auto", padding: "4px 0" }}>
              {queue.length === 0
                ? <div style={{ color: T.muted, fontFamily: "monospace", fontSize: 13, padding: "20px 0", flex: 1, textAlign: "center" }}>[ empty queue ]</div>
                : queue.map((v, i) => {
                  const isFront = i === 0;
                  const isBack = i === queue.length - 1;
                  const isNew = isBack && newBack;
                  const isRemoving = isFront && removingFront;
                  const isHL = isFront && hlFront;
                  const col = isRemoving ? T.red : isHL ? T.accent3 : isNew ? T.accent4 : T.border;
                  return (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 0 }}>
                      <div style={{
                        width: 52, height: 52, display: "flex", alignItems: "center", justifyContent: "center",
                        border: `2px solid ${col}`, borderRadius: 8, background: col + "18",
                        fontSize: 18, fontWeight: 800, fontFamily: "monospace", color: isHL || isRemoving || isNew ? col : T.text,
                        boxShadow: isHL ? `0 0 14px ${col}44` : "none", transition: "all .3s", flexShrink: 0,
                        animation: isNew ? "popIn .4s cubic-bezier(.34,1.56,.64,1)" : isRemoving ? "slideOut .4s ease" : "none",
                      }}>{v}</div>
                      {i < queue.length - 1 && <div style={{ width: 16, height: 2, background: T.dim }} />}
                    </div>
                  );
                })}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <Input value={input} onChange={setInput} placeholder="Value" onEnter={doEnqueue} />
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <Btn onClick={doEnqueue} disabled={running} color={T.accent4} sm>+ Enqueue</Btn>
            <Btn onClick={doDequeue} disabled={running || queue.length === 0} color={T.red} sm>- Dequeue</Btn>
            <Btn onClick={doPeek} disabled={running || queue.length === 0} color={T.accent3} sm>👁 Peek</Btn>
          </div>
        </Section>
        <Log entries={log} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Python Code">
          <CodePanel highlight={codeLine} code={`from collections import deque
queue = deque()

def enqueue(value):
    queue.append(value)   # add to BACK

def dequeue():
    if not queue: raise IndexError
    return queue.popleft() # remove FRONT

def peek():
    if not queue: raise IndexError
    return queue[0]       # view FRONT

def is_empty():
    return len(queue) == 0`} />
        </Section>
        <Section title="Stack vs Queue" badge="Comparison">
          <div style={{ fontFamily: "monospace", fontSize: 11 }}>
            {[["", "Stack", "Queue"], ["Order", "LIFO", "FIFO"], ["Insert at", "Top", "Back"], ["Remove from", "Top", "Front"], ["Use case", "Undo, recursion", "Scheduling, BFS"]].map(([a, b, c], i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", padding: "5px 0", borderBottom: `1px solid ${T.border}`, color: i === 0 ? T.accent : T.muted }}>
                <span>{a}</span><span style={{ color: T.accent2 }}>{b}</span><span style={{ color: T.accent4 }}>{c}</span>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 4. LINKED LIST (SINGLY)
// ══════════════════════════════════════════════════════════════════════════════
let llId = 0;
function LinkedListViz() {
  const [list, setList] = useState([{ id: ++llId, v: 10 }, { id: ++llId, v: 20 }, { id: ++llId, v: 30 }]);
  const [input, setInput] = useState("");
  const [log, setLog] = useState([]);
  const [running, setRunning] = useState(false);
  const [hl, setHl] = useState({});
  const [codeLine, setCodeLine] = useState(-1);

  const addLog = msg => setLog(p => [...p, msg]);
  const animate = async (steps) => {
    setRunning(true); setLog([]);
    for (const s of steps) {
      setHl(s.hl || {}); setCodeLine(s.cl ?? -1); addLog(s.msg);
      if (s.fn) s.fn();
      await sleep(750);
    }
    setHl({}); setCodeLine(-1); setRunning(false);
  };

  const doAppend = async () => {
    const v = parseInt(input); if (isNaN(v)) return;
    const steps = [];
    list.forEach((n, i) => steps.push({ hl: { [i]: "walk" }, cl: 4, msg: `Walking... current = Node(${n.v})` }));
    steps.push({ hl: { [list.length - 1]: "connect" }, cl: 5, msg: `tail.next = Node(${v})` });
    const newNode = { id: ++llId, v };
    steps.push({ hl: { [list.length]: "new" }, cl: 5, msg: `Node(${v}) appended ✅`, fn: () => setList(p => [...p, newNode]) });
    await animate(steps); setInput("");
  };

  const doPrepend = async () => {
    const v = parseInt(input); if (isNaN(v)) return;
    const newNode = { id: ++llId, v };
    await animate([
      { hl: {}, cl: 1, msg: `new_node = Node(${v})` },
      { hl: { 0: "connect" }, cl: 2, msg: `new_node.next = head (Node ${list[0]?.v ?? "None"})` },
      { hl: { 0: "new" }, cl: 3, msg: `head = new_node(${v}) ✅`, fn: () => setList(p => [newNode, ...p]) },
    ]);
    setInput("");
  };

  const doDelete = async () => {
    const v = parseInt(input); if (isNaN(v)) return;
    const idx = list.findIndex(n => n.v === v);
    if (idx === -1) { addLog(`Node(${v}) not found ❌`); return; }
    const steps = [];
    for (let i = 0; i <= idx; i++) steps.push({ hl: { [i]: i === idx ? "delete" : "walk" }, cl: i === idx ? 9 : 7, msg: `${i === idx ? `Found Node(${v})!` : `current = Node(${list[i].v}), not match`}` });
    if (idx > 0) steps.push({ hl: { [idx - 1]: "connect" }, cl: 10, msg: `prev.next = current.next (skip Node ${v})` });
    else steps.push({ hl: {}, cl: 11, msg: `head = head.next` });
    steps.push({ hl: {}, cl: 12, msg: `Node(${v}) deleted ✅`, fn: () => setList(p => p.filter(n => n.v !== v)) });
    await animate(steps); setInput("");
  };

  const colMap = { walk: T.accent2, new: T.accent4, delete: T.red, connect: T.accent3 };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Singly Linked List" badge="Dynamic Size">
          <div style={{ display: "flex", alignItems: "center", gap: 0, overflowX: "auto", paddingBottom: 8 }}>
            <div style={{ fontFamily: "monospace", fontSize: 10, color: T.accent, padding: "0 6px", border: `1px dashed ${T.accent}`, borderRadius: 6, marginRight: 8 }}>HEAD</div>
            {list.map((n, i) => {
              const hlType = hl[i];
              const c = colMap[hlType] || T.border;
              return (
                <div key={n.id} style={{ display: "flex", alignItems: "center" }}>
                  <div style={{
                    display: "flex", borderRadius: 10, overflow: "hidden", border: `2px solid ${c}`,
                    boxShadow: hlType ? `0 0 14px ${c}44` : "none", transition: "all .3s",
                    animation: hlType === "new" ? "popIn .4s cubic-bezier(.34,1.56,.64,1)" : "none",
                  }}>
                    <div style={{ padding: "10px 14px", background: c + "18", fontSize: 16, fontWeight: 800, color: hlType ? c : T.text, fontFamily: "monospace" }}>{n.v}</div>
                    <div style={{ padding: "10px 10px", background: T.card, fontSize: 11, color: T.muted, fontFamily: "monospace", display: "flex", alignItems: "center" }}>→</div>
                  </div>
                  {i < list.length - 1 && <div style={{ width: 14, height: 2, background: T.dim }} />}
                </div>
              );
            })}
            <div style={{ fontFamily: "monospace", fontSize: 10, color: T.accent2, padding: "0 6px", border: `1px dashed ${T.accent2}`, borderRadius: 6, marginLeft: 8 }}>NULL</div>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <Input value={input} onChange={setInput} placeholder="Value" onEnter={doAppend} />
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <Btn onClick={doAppend} disabled={running} color={T.accent4} sm>+ Append</Btn>
            <Btn onClick={doPrepend} disabled={running} color={T.accent} sm>← Prepend</Btn>
            <Btn onClick={doDelete} disabled={running} color={T.red} sm>✕ Delete</Btn>
          </div>
        </Section>
        <Log entries={log} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Python Code">
          <CodePanel highlight={codeLine} code={`class Node:
    def __init__(self, data):
        self.data = data
        self.next = None

def append(self, data):        # O(n)
    new = Node(data)
    cur = self.head
    while cur.next: cur = cur.next
    cur.next = new

def prepend(self, data):       # O(1)
    new = Node(data)
    new.next = self.head
    self.head = new

def delete(self, data):        # O(n)
    cur = self.head
    while cur.next:
        if cur.next.data == data:
            cur.next = cur.next.next
            return
        cur = cur.next`} />
        </Section>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 5. HASH TABLE VISUALIZER
// ══════════════════════════════════════════════════════════════════════════════
function HashViz() {
  const SIZE = 7;
  const initTable = () => Array(SIZE).fill(null).map(() => []);
  const [table, setTable] = useState(() => {
    const t = initTable();
    [["name", "Alice"], ["age", "25"], ["city", "NYC"]].forEach(([k, v]) => { const i = hashFn(k); t[i] = [...t[i], { k, v }]; });
    return t;
  });
  const [key, setKey] = useState(""); const [val, setVal] = useState("");
  const [log, setLog] = useState([]); const [running, setRunning] = useState(false);
  const [hlBucket, setHlBucket] = useState(-1); const [codeLine, setCodeLine] = useState(-1);

  function hashFn(k) { return [...k].reduce((h, c) => (h + c.charCodeAt(0)) % SIZE, 0); }

  const addLog = msg => setLog(p => [...p, msg]);

  const doInsert = async () => {
    if (!key || !val) return;
    setRunning(true); setLog([]);
    const idx = hashFn(key);
    addLog(`hash("${key}") = sum of char codes % ${SIZE} = ${idx}`);
    setCodeLine(2); setHlBucket(idx);
    await sleep(700);
    const collision = table[idx].length > 0;
    if (collision) { addLog(`Collision at bucket [${idx}]! Using chaining...`); setCodeLine(4); await sleep(700); }
    setTable(t => { const nt = t.map(b => [...b]); const existing = nt[idx].findIndex(e => e.k === key); if (existing >= 0) nt[idx][existing].v = val; else nt[idx] = [...nt[idx], { k: key, v: val }]; return nt; });
    addLog(`Stored "${key}": "${val}" in bucket [${idx}] ✅`);
    setCodeLine(5); await sleep(600);
    setHlBucket(-1); setCodeLine(-1); setRunning(false); setKey(""); setVal("");
  };

  const doSearch = async () => {
    if (!key) return;
    setRunning(true); setLog([]);
    const idx = hashFn(key);
    addLog(`hash("${key}") → bucket [${idx}]`);
    setCodeLine(8); setHlBucket(idx);
    await sleep(700);
    const found = table[idx].find(e => e.k === key);
    if (found) { addLog(`Found "${key}": "${found.v}" ✅`); setCodeLine(10); }
    else { addLog(`"${key}" not found in bucket [${idx}] ❌`); setCodeLine(11); }
    await sleep(800);
    setHlBucket(-1); setCodeLine(-1); setRunning(false); setKey("");
  };

  const doDelete = async () => {
    if (!key) return;
    setRunning(true); setLog([]);
    const idx = hashFn(key);
    addLog(`hash("${key}") → bucket [${idx}]`);
    setHlBucket(idx); setCodeLine(8);
    await sleep(700);
    const found = table[idx].find(e => e.k === key);
    if (found) {
      setTable(t => { const nt = t.map(b => [...b]); nt[idx] = nt[idx].filter(e => e.k !== key); return nt; });
      addLog(`Deleted "${key}" from bucket [${idx}] ✅`); setCodeLine(10);
    } else { addLog(`"${key}" not found ❌`); }
    await sleep(600);
    setHlBucket(-1); setCodeLine(-1); setRunning(false); setKey("");
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Hash Table" badge="O(1) average">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
            <Input value={key} onChange={setKey} placeholder="Key (string)" />
            <Input value={val} onChange={setVal} placeholder="Value" />
          </div>
          <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
            <Btn onClick={doInsert} disabled={running} color={T.accent4} sm>+ Insert</Btn>
            <Btn onClick={doSearch} disabled={running} color={T.accent} sm>🔍 Search</Btn>
            <Btn onClick={doDelete} disabled={running} color={T.red} sm>✕ Delete</Btn>
          </div>
          {table.map((bucket, i) => (
            <div key={i} style={{
              display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 6,
              background: hlBucket === i ? T.accent + "11" : "transparent",
              border: `1px solid ${hlBucket === i ? T.accent : T.border}`,
              borderRadius: 8, padding: "6px 10px", transition: "all .3s",
            }}>
              <div style={{ fontFamily: "monospace", fontSize: 12, color: T.accent, minWidth: 20, paddingTop: 2 }}>[{i}]</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {bucket.length === 0
                  ? <span style={{ color: T.muted, fontFamily: "monospace", fontSize: 11 }}>—</span>
                  : bucket.map((e, j) => (
                    <div key={j} style={{
                      background: T.card, border: `1px solid ${hlBucket === i ? T.accent : T.border}`,
                      borderRadius: 6, padding: "3px 8px", fontFamily: "monospace", fontSize: 11,
                    }}>
                      <span style={{ color: T.accent3 }}>{e.k}</span>
                      <span style={{ color: T.muted }}> → </span>
                      <span style={{ color: T.text }}>{e.v}</span>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </Section>
        <Log entries={log} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Python Code">
          <CodePanel highlight={codeLine} code={`class HashTable:
    def __init__(self, size=7):
        self.table = [[] for _ in range(size)]

    def _hash(self, key):
        return sum(ord(c) for c in key) % self.size

    def insert(self, key, value):
        idx = self._hash(key)
        for pair in self.table[idx]:
            if pair[0] == key:
                pair[1] = value; return
        self.table[idx].append([key, value])

    def search(self, key):
        idx = self._hash(key)
        for pair in self.table[idx]:
            if pair[0] == key: return pair[1]
        return None`} />
        </Section>
        <Section title="Complexity" badge="Big O">
          {[["Insert", "O(1) avg", T.accent4], ["Search", "O(1) avg", T.accent], ["Delete", "O(1) avg", T.red], ["Worst case", "O(n)", T.accent3]].map(([op, c, col]) => (
            <div key={op} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: `1px solid ${T.border}`, fontSize: 12, fontFamily: "monospace" }}>
              <span style={{ color: T.muted }}>{op}</span><Badge color={col}>{c}</Badge>
            </div>
          ))}
        </Section>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 6. BINARY SEARCH TREE
// ══════════════════════════════════════════════════════════════════════════════
function BSTViz() {
  const mkNode = (v, l = null, r = null) => ({ v, left: l, right: r, id: ++llId });
  const mkTree = () => {
    const root = mkNode(50);
    root.left = mkNode(30, mkNode(20), mkNode(40));
    root.right = mkNode(70, mkNode(60), mkNode(80));
    return root;
  };
  const [root, setRoot] = useState(mkTree);
  const [input, setInput] = useState("");
  const [log, setLog] = useState([]);
  const [running, setRunning] = useState(false);
  const [hlNodes, setHlNodes] = useState({});
  const [codeLine, setCodeLine] = useState(-1);
  const addLog = msg => setLog(p => [...p, msg]);

  const insertBST = (node, v) => {
    if (!node) return mkNode(v);
    if (v < node.v) return { ...node, left: insertBST(node.left, v) };
    if (v > node.v) return { ...node, right: insertBST(node.right, v) };
    return node;
  };

  const doInsert = async () => {
    const v = parseInt(input); if (isNaN(v)) return;
    setRunning(true); setLog([]);
    let cur = root; const path = [];
    while (cur) {
      path.push(cur.v);
      addLog(`At ${cur.v}: ${v} ${v < cur.v ? "< " + cur.v + " → go LEFT" : v > cur.v ? "> " + cur.v + " → go RIGHT" : "already exists"}`);
      setHlNodes({ [cur.v]: "walk" }); setCodeLine(v < cur.v ? 3 : 4);
      await sleep(700);
      if (v < cur.v) cur = cur.left;
      else if (v > cur.v) cur = cur.right;
      else break;
    }
    addLog(`Inserting ${v} ✅`);
    setRoot(r => insertBST(r, v));
    setHlNodes({ [v]: "new" }); await sleep(700);
    setHlNodes({}); setCodeLine(-1); setRunning(false); setInput("");
  };

  const doSearch = async () => {
    const v = parseInt(input); if (isNaN(v)) return;
    setRunning(true); setLog([]);
    let cur = root;
    while (cur) {
      setHlNodes({ [cur.v]: cur.v === v ? "found" : "walk" }); setCodeLine(cur.v === v ? 10 : (v < cur.v ? 11 : 12));
      addLog(`At ${cur.v}: ${v === cur.v ? `FOUND ${v}! 🎯` : v < cur.v ? `${v} < ${cur.v} → go LEFT` : `${v} > ${cur.v} → go RIGHT`}`);
      await sleep(800);
      if (cur.v === v) break;
      cur = v < cur.v ? cur.left : cur.right;
    }
    if (!cur) addLog(`${v} not found ❌`);
    await sleep(500); setHlNodes({}); setCodeLine(-1); setRunning(false); setInput("");
  };

  // Tree renderer
  const renderTree = (node, x, y, spread) => {
    if (!node) return null;
    const hlType = hlNodes[node.v];
    const c = hlType === "walk" ? T.accent2 : hlType === "new" ? T.accent4 : hlType === "found" ? T.accent3 : T.border;
    const lx = x - spread, rx = x + spread, cy = y + 64;
    return (
      <g key={node.id}>
        {node.left && <line x1={x} y1={y} x2={lx} y2={cy} stroke={T.dim} strokeWidth={1.5} />}
        {node.right && <line x1={x} y1={y} x2={rx} y2={cy} stroke={T.dim} strokeWidth={1.5} />}
        <circle cx={x} cy={y} r={20} fill={c + "33"} stroke={c} strokeWidth={2} style={{ transition: "all .3s" }} />
        <text x={x} y={y + 5} textAnchor="middle" fill={hlType ? c : T.text} fontSize={13} fontWeight={800} fontFamily="monospace">{node.v}</text>
        {renderTree(node.left, lx, cy, spread * 0.55)}
        {renderTree(node.right, rx, cy, spread * 0.55)}
      </g>
    );
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Binary Search Tree" badge="left < root < right">
          <div style={{ background: "#03030a", borderRadius: 10, border: `1px solid ${T.border}`, marginBottom: 10 }}>
            <svg width="100%" viewBox="0 0 340 220">
              {renderTree(root, 170, 30, 70)}
            </svg>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Input value={input} onChange={setInput} placeholder="Value" onEnter={doInsert} />
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <Btn onClick={doInsert} disabled={running} color={T.accent4} sm>+ Insert</Btn>
            <Btn onClick={doSearch} disabled={running} color={T.accent} sm>🔍 Search</Btn>
            <Btn onClick={() => { setRoot(mkTree()); setLog([]); }} disabled={running} color={T.muted} sm>↺ Reset</Btn>
          </div>
        </Section>
        <Log entries={log} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Python Code">
          <CodePanel highlight={codeLine} code={`class BST:
    def insert(self, root, val):
        if not root: return Node(val)
        if val < root.val:
            root.left = self.insert(root.left, val)
        elif val > root.val:
            root.right = self.insert(root.right, val)
        return root

    def search(self, root, val):
        if not root: return False
        if root.val == val: return True
        if val < root.val:
            return self.search(root.left, val)
        return self.search(root.right, val)

    def inorder(self, root):  # sorted output!
        if root:
            self.inorder(root.left)
            print(root.val)
            self.inorder(root.right)`} />
        </Section>
        <Section title="BST Properties" badge="Key Rules">
          {["Left subtree: all values < root", "Right subtree: all values > root", "No duplicates (usually)", "Inorder traversal = sorted array", "Avg: O(log n) · Worst: O(n)"].map(p => (
            <div key={p} style={{ fontSize: 11, color: T.muted, padding: "3px 0", fontFamily: "monospace" }}>▸ {p}</div>
          ))}
        </Section>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 7. SORTING ALGORITHMS
// ══════════════════════════════════════════════════════════════════════════════
function SortingViz() {
  const genArr = () => Array.from({ length: 12 }, () => Math.floor(Math.random() * 80) + 10);
  const [arr, setArr] = useState(genArr);
  const [comparing, setComparing] = useState([]);
  const [sorted, setSorted] = useState([]);
  const [algo, setAlgo] = useState("bubble");
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState([]);
  const [codeLine, setCodeLine] = useState(-1);
  const [swapping, setSwapping] = useState([]);
  const stopRef = useRef(false);

  const addLog = msg => setLog(p => [...p, msg]);

  const runSort = async () => {
    stopRef.current = false;
    setRunning(true); setSorted([]); setLog([]);
    const a = [...arr];

    if (algo === "bubble") {
      addLog("Bubble Sort: repeatedly swap adjacent if out of order");
      for (let i = 0; i < a.length && !stopRef.current; i++) {
        for (let j = 0; j < a.length - i - 1 && !stopRef.current; j++) {
          setComparing([j, j + 1]); setCodeLine(2);
          addLog(`Comparing a[${j}]=${a[j]} and a[${j + 1}]=${a[j + 1]}`);
          await sleep(200);
          if (a[j] > a[j + 1]) {
            setSwapping([j, j + 1]); setCodeLine(3);
            [a[j], a[j + 1]] = [a[j + 1], a[j]];
            setArr([...a]); await sleep(200);
            setSwapping([]);
          }
        }
        setSorted(p => [...p, a.length - i - 1]);
      }
    } else if (algo === "selection") {
      addLog("Selection Sort: find min in unsorted, swap to front");
      for (let i = 0; i < a.length && !stopRef.current; i++) {
        let minIdx = i;
        for (let j = i + 1; j < a.length && !stopRef.current; j++) {
          setComparing([minIdx, j]); setCodeLine(3);
          addLog(`Min=${a[minIdx]}, checking a[${j}]=${a[j]}`);
          await sleep(200);
          if (a[j] < a[minIdx]) minIdx = j;
        }
        setSwapping([i, minIdx]); setCodeLine(5);
        [a[i], a[minIdx]] = [a[minIdx], a[i]];
        setArr([...a]); await sleep(250);
        setSwapping([]); setSorted(p => [...p, i]);
      }
    } else if (algo === "insertion") {
      addLog("Insertion Sort: build sorted array one element at a time");
      setSorted([0]);
      for (let i = 1; i < a.length && !stopRef.current; i++) {
        const key = a[i]; let j = i - 1;
        setCodeLine(2); addLog(`Inserting ${key} into sorted portion`);
        while (j >= 0 && a[j] > key && !stopRef.current) {
          setComparing([j, j + 1]); setCodeLine(3);
          a[j + 1] = a[j]; setArr([...a]);
          await sleep(200); j--;
        }
        a[j + 1] = key; setArr([...a]);
        setSorted(p => [...p, i]); await sleep(150);
      }
    }

    if (!stopRef.current) { setSorted(Array.from({ length: a.length }, (_, i) => i)); addLog("Sorted! ✅"); }
    setComparing([]); setSwapping([]); setCodeLine(-1); setRunning(false);
  };

  const stop = () => { stopRef.current = true; };
  const reset = () => { stopRef.current = true; setTimeout(() => { setArr(genArr()); setSorted([]); setComparing([]); setSwapping([]); setLog([]); setCodeLine(-1); setRunning(false); }, 100); };

  const codes = {
    bubble: `def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(n - i - 1):
            if arr[j] > arr[j+1]:
                arr[j], arr[j+1] = arr[j+1], arr[j]
    return arr   # O(n²) time · O(1) space`,
    selection: `def selection_sort(arr):
    n = len(arr)
    for i in range(n):
        min_idx = i
        for j in range(i+1, n):
            if arr[j] < arr[min_idx]:
                min_idx = j
        arr[i], arr[min_idx] = arr[min_idx], arr[i]
    return arr   # O(n²) time · O(1) space`,
    insertion: `def insertion_sort(arr):
    for i in range(1, len(arr)):
        key = arr[i]; j = i - 1
        while j >= 0 and arr[j] > key:
            arr[j+1] = arr[j]; j -= 1
        arr[j+1] = key
    return arr   # O(n²) worst · O(n) best`,
  };

  const maxV = Math.max(...arr);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Sorting Algorithms" badge="Visual Step-by-Step">
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            {["bubble", "selection", "insertion"].map(a => (
              <button key={a} onClick={() => !running && setAlgo(a)} style={{
                flex: 1, padding: "6px 4px", background: algo === a ? T.accent + "22" : "transparent",
                border: `1.5px solid ${algo === a ? T.accent : T.border}`, borderRadius: 8,
                color: algo === a ? T.accent : T.muted, fontWeight: 700, fontSize: 11, cursor: "pointer",
                fontFamily: "monospace", textTransform: "capitalize",
              }}>{a}</button>
            ))}
          </div>
          {/* Bar chart */}
          <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 130, marginBottom: 8 }}>
            {arr.map((v, i) => {
              const isCmp = comparing.includes(i);
              const isSrt = sorted.includes(i);
              const isSwp = swapping.includes(i);
              const c = isSwp ? T.red : isCmp ? T.accent3 : isSrt ? T.accent4 : T.accent2;
              return (
                <div key={i} style={{
                  flex: 1, height: `${(v / maxV) * 120}px`, background: c + (isCmp || isSwp ? "ff" : "88"),
                  borderRadius: "4px 4px 0 0", transition: "height .15s, background .15s",
                  border: `1px solid ${c}`, boxSizing: "border-box",
                }} title={v} />
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <Btn onClick={runSort} disabled={running} color={T.accent4} sm>▶ Sort</Btn>
            <Btn onClick={stop} disabled={!running} color={T.red} sm>⏹ Stop</Btn>
            <Btn onClick={reset} color={T.muted} sm>↺ Shuffle</Btn>
          </div>
        </Section>
        <Log entries={log} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Python Code">
          <CodePanel highlight={codeLine} code={codes[algo]} />
        </Section>
        <Section title="Algorithm Comparison" badge="Big O">
          <div style={{ fontFamily: "monospace", fontSize: 11 }}>
            {[["Algorithm", "Best", "Avg", "Worst"], ["Bubble", "O(n)", "O(n²)", "O(n²)"], ["Selection", "O(n²)", "O(n²)", "O(n²)"], ["Insertion", "O(n)", "O(n²)", "O(n²)"], ["Merge", "O(n log n)", "O(n log n)", "O(n log n)"], ["Quick", "O(n log n)", "O(n log n)", "O(n²)"]].map((row, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr 1fr", padding: "5px 0", borderBottom: `1px solid ${T.border}`, color: i === 0 ? T.accent : T.muted }}>
                {row.map((c, j) => <span key={j} style={{ color: j === 3 && i > 0 ? T.red : undefined }}>{c}</span>)}
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 8. BINARY SEARCH
// ══════════════════════════════════════════════════════════════════════════════
function BinarySearchViz() {
  const [arr] = useState([3, 7, 12, 18, 24, 31, 39, 45, 52, 60, 71, 88]);
  const [target, setTarget] = useState("");
  const [log, setLog] = useState([]);
  const [running, setRunning] = useState(false);
  const [lo, setLo] = useState(-1); const [hi, setHi] = useState(-1); const [mid, setMid] = useState(-1);
  const [found, setFound] = useState(-1); const [eliminated, setEliminated] = useState([]);
  const [codeLine, setCodeLine] = useState(-1);
  const addLog = msg => setLog(p => [...p, msg]);

  const doSearch = async () => {
    const t = parseInt(target); if (isNaN(t)) return;
    setRunning(true); setLog([]); setFound(-1); setEliminated([]);
    addLog(`Binary Search for ${t} in sorted array`);
    let l = 0, h = arr.length - 1;
    setLo(l); setHi(h);
    while (l <= h) {
      const m = Math.floor((l + h) / 2);
      setMid(m); setCodeLine(3);
      addLog(`lo=${l}, hi=${h} → mid=${m}, arr[mid]=${arr[m]}`);
      await sleep(900);
      if (arr[m] === t) { setFound(m); setCodeLine(4); addLog(`Found ${t} at index ${m}! 🎯`); break; }
      else if (arr[m] < t) {
        addLog(`${arr[m]} < ${t} → search RIGHT half`);
        setEliminated(p => [...p, ...Array.from({ length: m - l + 1 }, (_, i) => l + i)]);
        l = m + 1; setLo(l); setCodeLine(6);
      } else {
        addLog(`${arr[m]} > ${t} → search LEFT half`);
        setEliminated(p => [...p, ...Array.from({ length: h - m + 1 }, (_, i) => m + i)]);
        h = m - 1; setHi(h); setCodeLine(8);
      }
      await sleep(700);
    }
    if (found === -1 && !arr.includes(t)) addLog(`${t} not found ❌`);
    setMid(-1); setLo(-1); setHi(-1); setCodeLine(-1); setRunning(false);
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Binary Search" badge="O(log n) · Sorted arrays only">
          <div style={{ fontSize: 11, color: T.muted, fontFamily: "monospace", marginBottom: 8 }}>
            Sorted array ↓
          </div>
          <div style={{ display: "flex", gap: 3, flexWrap: "wrap", marginBottom: 12 }}>
            {arr.map((v, i) => {
              const isFound = found === i;
              const isMid = mid === i;
              const isElim = eliminated.includes(i);
              const isLo = lo === i; const isHi = hi === i;
              const c = isFound ? T.accent4 : isMid ? T.accent3 : isLo || isHi ? T.accent : T.border;
              return (
                <div key={i} style={{ textAlign: "center" }}>
                  <div style={{
                    width: 42, height: 42, display: "flex", alignItems: "center", justifyContent: "center",
                    border: `2px solid ${c}`, borderRadius: 8,
                    background: isElim ? "#1a0a0a" : c + "22",
                    fontSize: 13, fontWeight: 700, fontFamily: "monospace",
                    color: isElim ? T.dim : isFound ? T.accent4 : isMid ? T.accent3 : T.text,
                    opacity: isElim ? 0.35 : 1, transition: "all .4s",
                    boxShadow: isFound ? `0 0 16px ${T.accent4}66` : isMid ? `0 0 12px ${T.accent3}44` : "none",
                    textDecoration: isElim ? "line-through" : "none",
                  }}>{v}</div>
                  <div style={{ fontSize: 8, fontFamily: "monospace", marginTop: 2, color: isLo ? T.accent : isHi ? T.accent : isMid ? T.accent3 : T.muted }}>
                    {isLo && isHi ? "lo=hi" : isLo ? "lo" : isHi ? "hi" : isMid ? "mid" : i}
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Input value={target} onChange={setTarget} placeholder="Search for..." onEnter={doSearch} />
            <Btn onClick={doSearch} disabled={running} color={T.accent} sm>▶ Search</Btn>
          </div>
          <div style={{ fontSize: 11, color: T.muted, fontFamily: "monospace", marginTop: 8 }}>
            Try: {arr.slice(0, 5).join(", ")}... (or a missing number!)
          </div>
        </Section>
        <Log entries={log} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Python Code">
          <CodePanel highlight={codeLine} code={`def binary_search(arr, target):
    lo, hi = 0, len(arr) - 1

    while lo <= hi:
        mid = (lo + hi) // 2
        if arr[mid] == target:
            return mid          # FOUND!
        elif arr[mid] < target:
            lo = mid + 1        # search right
        else:
            hi = mid - 1        # search left

    return -1   # not found

# Why O(log n)?
# Each step eliminates HALF the array
# 12 elements → at most 4 steps (log₂12 ≈ 3.58)`} />
        </Section>
        <Section title="Linear vs Binary" badge="Comparison">
          <div style={{ fontFamily: "monospace", fontSize: 11, color: T.muted }}>
            {[["Array Size", "Linear", "Binary"], ["10", "10 steps", "4 steps"], ["100", "100 steps", "7 steps"], ["1,000", "1,000 steps", "10 steps"], ["1,000,000", "1M steps", "20 steps"]].map((r, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", padding: "5px 0", borderBottom: `1px solid ${T.border}`, color: i === 0 ? T.accent : undefined }}>
                {r.map((c, j) => <span key={j} style={{ color: j === 2 && i > 0 ? T.accent4 : undefined }}>{c}</span>)}
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 9. GRAPH (BFS / DFS)
// ══════════════════════════════════════════════════════════════════════════════
function GraphViz() {
  const NODES = { A: [220, 50], B: [100, 140], C: [340, 140], D: [60, 250], E: [180, 240], F: [300, 250], G: [400, 250] };
  const EDGES = [["A", "B"], ["A", "C"], ["B", "D"], ["B", "E"], ["C", "F"], ["C", "G"], ["E", "F"]];
  const ADJ = Object.fromEntries(Object.keys(NODES).map(n => [n, []]));
  EDGES.forEach(([a, b]) => { ADJ[a].push(b); ADJ[b].push(a); });

  const [visited, setVisited] = useState([]);
  const [queue, setQueue] = useState([]);
  const [current, setCurrent] = useState(null);
  const [log, setLog] = useState([]);
  const [running, setRunning] = useState(false);
  const [algo, setAlgo] = useState("bfs");
  const [codeLine, setCodeLine] = useState(-1);
  const addLog = msg => setLog(p => [...p, msg]);

  const runBFS = async () => {
    setRunning(true); setLog([]); setVisited([]); setQueue([]); setCurrent(null);
    addLog("BFS: explore level by level using a queue");
    const vis = new Set(); const q = ["A"]; vis.add("A");
    setQueue(["A"]);
    while (q.length > 0) {
      const node = q.shift(); setCurrent(node);
      setCodeLine(4); addLog(`Dequeue: visiting ${node}`);
      await sleep(700);
      setVisited([...vis]);
      for (const nb of ADJ[node]) {
        if (!vis.has(nb)) {
          vis.add(nb); q.push(nb);
          setQueue([...q]); setCodeLine(7);
          addLog(`  → enqueue neighbor ${nb}`);
          await sleep(400);
        }
      }
    }
    addLog(`BFS complete! Order: A→B→C→D→E→F→G ✅`);
    setCurrent(null); setQueue([]); setCodeLine(-1); setRunning(false);
  };

  const runDFS = async () => {
    setRunning(true); setLog([]); setVisited([]); setQueue([]); setCurrent(null);
    addLog("DFS: explore as deep as possible using recursion/stack");
    const vis = new Set();
    const dfs = async (node) => {
      vis.add(node); setCurrent(node); setVisited([...vis]);
      setCodeLine(2); addLog(`Visit: ${node} — going deeper...`);
      await sleep(700);
      for (const nb of ADJ[node]) {
        if (!vis.has(nb)) { setCodeLine(4); addLog(`  → exploring ${nb} from ${node}`); await sleep(300); await dfs(nb); }
      }
    };
    await dfs("A");
    addLog(`DFS complete! ✅`);
    setCurrent(null); setCodeLine(-1); setRunning(false);
  };

  const nodeColor = (n) => {
    if (n === current) return T.accent3;
    if (visited.includes(n)) return T.accent4;
    if (queue.includes(n)) return T.accent;
    return T.border;
  };

  const codes = {
    bfs: `from collections import deque
def bfs(graph, start):
    visited, queue = set(), deque([start])
    visited.add(start)
    while queue:
        node = queue.popleft()
        print(node)            # process node
        for nb in graph[node]:
            if nb not in visited:
                visited.add(nb)
                queue.append(nb)`,
    dfs: `def dfs(graph, node, visited=set()):
    visited.add(node)
    print(node)            # process node
    for nb in graph[node]:
        if nb not in visited:
            dfs(graph, nb, visited)

# Iterative DFS with explicit stack:
def dfs_iter(graph, start):
    stack, visited = [start], set()
    while stack:
        node = stack.pop()
        if node not in visited:
            visited.add(node); print(node)
            stack.extend(graph[node])`
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Graph Traversal" badge="BFS · DFS">
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            {["bfs", "dfs"].map(a => (
              <button key={a} onClick={() => !running && setAlgo(a)} style={{
                flex: 1, padding: "7px", background: algo === a ? T.accent + "22" : "transparent",
                border: `1.5px solid ${algo === a ? T.accent : T.border}`, borderRadius: 8,
                color: algo === a ? T.accent : T.muted, fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "monospace",
              }}>{a.toUpperCase()}</button>
            ))}
          </div>
          <div style={{ background: "#03030a", borderRadius: 10, border: `1px solid ${T.border}` }}>
            <svg width="100%" viewBox="0 0 460 300">
              {EDGES.map(([a, b], i) => (
                <line key={i} x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]} stroke={T.dim} strokeWidth={1.5} />
              ))}
              {Object.entries(NODES).map(([n, [x, y]]) => {
                const c = nodeColor(n);
                return (
                  <g key={n}>
                    <circle cx={x} cy={y} r={22} fill={c + "33"} stroke={c} strokeWidth={2} style={{ transition: "all .4s" }} />
                    <text x={x} y={y + 5} textAnchor="middle" fill={c === T.border ? T.text : c} fontSize={14} fontWeight={800} fontFamily="monospace">{n}</text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 8, alignItems: "center" }}>
            {[["🟡 Current", T.accent3], ["🟢 Visited", T.accent4], ["🔵 In Queue", T.accent]].map(([l, c]) => (
              <div key={l} style={{ fontSize: 10, fontFamily: "monospace", color: c }}>{l}</div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <Btn onClick={algo === "bfs" ? runBFS : runDFS} disabled={running} color={T.accent4} sm>▶ Run {algo.toUpperCase()}</Btn>
          </div>
        </Section>
        <Log entries={log} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Python Code">
          <CodePanel highlight={codeLine} code={codes[algo]} />
        </Section>
        <Section title="BFS vs DFS" badge="When to use">
          <div style={{ fontFamily: "monospace", fontSize: 11 }}>
            {[["", "BFS", "DFS"], ["Uses", "Queue", "Stack/Recursion"], ["Explores", "Level by level", "Deep first"], ["Finds", "Shortest path", "Any path"], ["Space", "O(w) width", "O(h) height"], ["Good for", "Shortest path", "Cycle detect"]].map((r, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr 1.2fr", padding: "5px 0", borderBottom: `1px solid ${T.border}`, color: i === 0 ? T.accent : T.muted }}>
                {r.map((c, j) => <span key={j}>{c}</span>)}
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 10. HEAP VISUALIZER
// ══════════════════════════════════════════════════════════════════════════════
function HeapViz() {
  const [heap, setHeap] = useState([1, 5, 3, 10, 8, 7]);
  const [input, setInput] = useState("");
  const [log, setLog] = useState([]);
  const [running, setRunning] = useState(false);
  const [hlIdx, setHlIdx] = useState([]);
  const [codeLine, setCodeLine] = useState(-1);
  const addLog = msg => setLog(p => [...p, msg]);

  const parent = i => Math.floor((i - 1) / 2);
  const left = i => 2 * i + 1;
  const right = i => 2 * i + 2;

  const doInsert = async () => {
    const v = parseInt(input); if (isNaN(v)) return;
    setRunning(true); setLog([]);
    const h = [...heap, v]; setHeap([...h]);
    let i = h.length - 1;
    addLog(`Insert ${v} at index ${i}`); setHlIdx([i]); setCodeLine(2);
    await sleep(600);
    while (i > 0 && h[parent(i)] > h[i]) {
      const p = parent(i);
      setHlIdx([i, p]); setCodeLine(4);
      addLog(`h[${i}]=${h[i]} < h[${p}]=${h[p]} → swap (bubble up)`);
      [h[i], h[p]] = [h[p], h[i]]; setHeap([...h]);
      await sleep(700); i = p;
    }
    addLog(`${v} in correct position ✅`); setHlIdx([]); setCodeLine(-1); setRunning(false); setInput("");
  };

  const doExtract = async () => {
    if (heap.length === 0) return;
    setRunning(true); setLog([]);
    const h = [...heap]; const min = h[0];
    addLog(`Extract min: ${min}`); setHlIdx([0]); setCodeLine(8);
    await sleep(600);
    h[0] = h[h.length - 1]; h.pop(); setHeap([...h]);
    addLog(`Move last element to root, bubble down...`); setCodeLine(9);
    let i = 0;
    while (true) {
      let smallest = i; const l = left(i); const r = right(i);
      if (l < h.length && h[l] < h[smallest]) smallest = l;
      if (r < h.length && h[r] < h[smallest]) smallest = r;
      if (smallest === i) break;
      setHlIdx([i, smallest]); setCodeLine(11);
      addLog(`h[${i}]=${h[i]} > h[${smallest}]=${h[smallest]} → swap (bubble down)`);
      [h[i], h[smallest]] = [h[smallest], h[i]]; setHeap([...h]);
      await sleep(700); i = smallest;
    }
    addLog(`Heap property restored ✅`); setHlIdx([]); setCodeLine(-1); setRunning(false);
  };

  const renderHeap = (i, x, y, spread) => {
    if (i >= heap.length) return null;
    const isHL = hlIdx.includes(i);
    const c = isHL ? (hlIdx[0] === i ? T.accent3 : T.accent) : T.border;
    const lx = x - spread, rx = x + spread, cy = y + 56;
    return (
      <g key={i}>
        {left(i) < heap.length && <line x1={x} y1={y} x2={lx} y2={cy} stroke={T.dim} strokeWidth={1.5} />}
        {right(i) < heap.length && <line x1={x} y1={y} x2={rx} y2={cy} stroke={T.dim} strokeWidth={1.5} />}
        <circle cx={x} cy={y} r={20} fill={c + "33"} stroke={c} strokeWidth={2} style={{ transition: "all .3s" }} />
        <text x={x} y={y + 5} textAnchor="middle" fill={isHL ? c : T.text} fontSize={13} fontWeight={800} fontFamily="monospace">{heap[i]}</text>
        {renderHeap(left(i), lx, cy, spread * 0.55)}
        {renderHeap(right(i), rx, cy, spread * 0.55)}
      </g>
    );
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Min Heap" badge="parent ≤ children always">
          <div style={{ background: "#03030a", borderRadius: 10, border: `1px solid ${T.border}`, marginBottom: 10 }}>
            <svg width="100%" viewBox="0 0 340 200">{renderHeap(0, 170, 30, 70)}</svg>
          </div>
          <div style={{ fontSize: 10, fontFamily: "monospace", color: T.muted, marginBottom: 8 }}>
            Array: [{heap.join(", ")}]
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Input value={input} onChange={setInput} placeholder="Value" onEnter={doInsert} />
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <Btn onClick={doInsert} disabled={running} color={T.accent4} sm>+ Insert</Btn>
            <Btn onClick={doExtract} disabled={running || heap.length === 0} color={T.red} sm>⬆ Extract Min</Btn>
          </div>
        </Section>
        <Log entries={log} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Python Code">
          <CodePanel highlight={codeLine} code={`import heapq

heap = []

def insert(val):
    heapq.heappush(heap, val)
    # Bubbles UP: O(log n)

def extract_min():
    return heapq.heappop(heap)
    # Removes root, bubbles DOWN: O(log n)

def peek_min():
    return heap[0]  # O(1)

# Parent of i = (i-1)//2
# Left child  = 2i + 1
# Right child = 2i + 2`} />
        </Section>
        <Section title="Heap vs BST" badge="Key Difference">
          {["Heap: only guarantees min/max at top", "BST: guarantees full sorted order", "Heap insert/extract: O(log n)", "Heap is a complete binary tree", "Used in: Priority Queue, Dijkstra's, Heap Sort"].map(p => (
            <div key={p} style={{ fontSize: 11, color: T.muted, padding: "3px 0", fontFamily: "monospace" }}>▸ {p}</div>
          ))}
        </Section>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 11. RECURSION VISUALIZER
// ══════════════════════════════════════════════════════════════════════════════
function RecursionViz() {
  const [n, setN] = useState("5");
  const [algo, setAlgo] = useState("factorial");
  const [tree, setTree] = useState([]);
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState([]);
  const [codeLine, setCodeLine] = useState(-1);
  const addLog = msg => setLog(p => [...p, msg]);

  const runFactorial = async () => {
    const num = parseInt(n); if (isNaN(num) || num > 8) return;
    setRunning(true); setLog([]); setTree([]);
    const calls = [];
    const fact = async (x, depth) => {
      const id = calls.length;
      calls.push({ id, label: `fact(${x})`, depth, result: null, returning: false });
      setTree([...calls]); setCodeLine(x <= 1 ? 2 : 3);
      addLog(`${"  ".repeat(depth)}→ factorial(${x}) called`);
      await sleep(500);
      if (x <= 1) {
        calls[id].result = 1; calls[id].returning = true;
        setTree([...calls]); addLog(`${"  ".repeat(depth)}← returns 1 (base case)`);
        await sleep(400); return 1;
      }
      const r = await fact(x - 1, depth + 1);
      calls[id].result = x * r; calls[id].returning = true;
      setTree([...calls]); setCodeLine(3);
      addLog(`${"  ".repeat(depth)}← ${x} × ${r} = ${x * r}`);
      await sleep(500); return x * r;
    };
    await fact(num, 0);
    addLog(`Final: ${num}! = ${calls[0].result} ✅`);
    setCodeLine(-1); setRunning(false);
  };

  const runFib = async () => {
    const num = parseInt(n); if (isNaN(num) || num > 7) return;
    setRunning(true); setLog([]); setTree([]);
    const calls = [];
    const fib = async (x, depth) => {
      const id = calls.length;
      calls.push({ id, label: `fib(${x})`, depth, result: null, returning: false });
      setTree([...calls]); setCodeLine(x <= 1 ? 2 : 3);
      addLog(`${"  ".repeat(depth)}→ fib(${x})`);
      await sleep(300);
      if (x <= 1) {
        calls[id].result = x; calls[id].returning = true;
        setTree([...calls]); addLog(`${"  ".repeat(depth)}← base: ${x}`);
        await sleep(300); return x;
      }
      const a = await fib(x - 1, depth + 1);
      const b = await fib(x - 2, depth + 1);
      calls[id].result = a + b; calls[id].returning = true;
      setTree([...calls]); addLog(`${"  ".repeat(depth)}← fib(${x-1})+fib(${x-2}) = ${a+b}`);
      await sleep(400); return a + b;
    };
    await fib(num, 0);
    addLog(`fib(${num}) = ${calls[0].result} ✅`);
    setCodeLine(-1); setRunning(false);
  };

  const codes = {
    factorial: `def factorial(n):
    if n <= 1:       # BASE CASE
        return 1
    return n * factorial(n - 1)  # RECURSIVE CASE

# Call stack for factorial(4):
# fact(4) → 4 * fact(3)
#   fact(3) → 3 * fact(2)
#     fact(2) → 2 * fact(1)
#       fact(1) → 1  ← base case
#     ← 2 * 1 = 2
#   ← 3 * 2 = 6
# ← 4 * 6 = 24`,
    fibonacci: `def fib(n):
    if n <= 1:       # BASE CASE
        return n
    return fib(n-1) + fib(n-2)  # TWO recursive calls

# Warning: naive fib is O(2^n)!
# Use memoization for O(n):
from functools import lru_cache
@lru_cache(maxsize=None)
def fib_memo(n):
    if n <= 1: return n
    return fib_memo(n-1) + fib_memo(n-2)`
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Recursion Call Stack" badge="Base case + Recursive case">
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            {["factorial", "fibonacci"].map(a => (
              <button key={a} onClick={() => !running && setAlgo(a)} style={{
                flex: 1, padding: "6px 4px", background: algo === a ? T.accent + "22" : "transparent",
                border: `1.5px solid ${algo === a ? T.accent : T.border}`, borderRadius: 8,
                color: algo === a ? T.accent : T.muted, fontWeight: 700, fontSize: 11, cursor: "pointer", fontFamily: "monospace",
              }}>{a}</button>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, minHeight: 180, marginBottom: 8, overflowY: "auto", maxHeight: 200 }}>
            {tree.length === 0 && <div style={{ color: T.muted, fontFamily: "monospace", fontSize: 12, padding: 8 }}>Call stack appears here...</div>}
            {tree.map((call) => (
              <div key={call.id} style={{
                marginLeft: call.depth * 18,
                background: call.returning ? T.accent4 + "18" : T.accent2 + "18",
                border: `1px solid ${call.returning ? T.accent4 : T.accent2}`,
                borderRadius: 6, padding: "4px 10px", fontFamily: "monospace", fontSize: 12,
                display: "flex", justifyContent: "space-between", alignItems: "center",
                transition: "all .3s",
              }}>
                <span style={{ color: call.returning ? T.accent4 : T.accent2 }}>{call.label}</span>
                {call.result !== null && <span style={{ color: T.accent3, fontSize: 11 }}>→ {call.result}</span>}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Input value={n} onChange={setN} placeholder={algo === "factorial" ? "n (max 8)" : "n (max 7)"} />
            <Btn onClick={algo === "factorial" ? runFactorial : runFib} disabled={running} color={T.accent4} sm>▶ Run</Btn>
          </div>
        </Section>
        <Log entries={log} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Python Code">
          <CodePanel highlight={codeLine} code={codes[algo]} />
        </Section>
        <Section title="Recursion Rules" badge="Always remember">
          {["Every recursion MUST have a base case", "Base case stops the recursion", "Each call reduces the problem size", "Uses the call stack (O(n) space)", "Too deep → Stack Overflow!", "Tail recursion can be optimized"].map(p => (
            <div key={p} style={{ fontSize: 11, color: T.muted, padding: "3px 0", fontFamily: "monospace" }}>▸ {p}</div>
          ))}
        </Section>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 12. TRIE VISUALIZER
// ══════════════════════════════════════════════════════════════════════════════
function TrieViz() {
  const mkTrie = () => {
    const root = { char: "ROOT", children: {}, isEnd: false };
    ["cat", "car", "card", "care", "do", "dog"].forEach(word => {
      let cur = root;
      for (const c of word) {
        if (!cur.children[c]) cur.children[c] = { char: c, children: {}, isEnd: false };
        cur = cur.children[c];
      }
      cur.isEnd = true;
    });
    return root;
  };
  const [trie, setTrie] = useState(mkTrie);
  const [input, setInput] = useState("");
  const [searchWord, setSearchWord] = useState("");
  const [log, setLog] = useState([]);
  const [hlPath, setHlPath] = useState([]);
  const [running, setRunning] = useState(false);
  const addLog = msg => setLog(p => [...p, msg]);

  const doInsert = async () => {
    const word = input.toLowerCase().replace(/[^a-z]/g, ""); if (!word) return;
    setRunning(true); setLog([]); setHlPath([]);
    addLog(`Inserting "${word}" into trie`);
    const path = [];
    let cur = trie; let changed = false;
    for (const c of word) {
      path.push(c); setHlPath([...path]);
      if (!cur.children[c]) { cur.children[c] = { char: c, children: {}, isEnd: false }; changed = true; addLog(`  Created new node '${c}'`); }
      else addLog(`  Node '${c}' exists, continuing...`);
      cur = cur.children[c]; await sleep(500);
    }
    cur.isEnd = true; setTrie({ ...trie });
    addLog(`Marked end of word "${word}" ✅`);
    await sleep(400); setHlPath([]); setCodeLine(-1); setRunning(false); setInput("");
  };

  const [codeLine, setCodeLine] = useState(-1);

  const doSearch = async () => {
    const word = searchWord.toLowerCase().replace(/[^a-z]/g, ""); if (!word) return;
    setRunning(true); setLog([]); setHlPath([]);
    addLog(`Searching for "${word}"`);
    let cur = trie; const path = [];
    let found = true;
    for (const c of word) {
      path.push(c); setHlPath([...path]);
      if (!cur.children[c]) { addLog(`  '${c}' not found! "${word}" doesn't exist ❌`); found = false; break; }
      addLog(`  Found '${c}', going deeper...`); cur = cur.children[c]; await sleep(500);
    }
    if (found) {
      if (cur.isEnd) addLog(`"${word}" found in trie! ✅`);
      else addLog(`"${word}" is a prefix only, not a complete word ⚠️`);
    }
    await sleep(400); setHlPath([]); setRunning(false); setSearchWord("");
  };

  // Render trie nodes
  const renderNode = (node, x, y, spread, path = []) => {
    if (node.char === "ROOT") {
      const entries = Object.values(node.children);
      const totalW = Math.max(entries.length * 80, 80);
      return (
        <g>
          <circle cx={x} cy={y} r={16} fill={T.accent2 + "33"} stroke={T.accent2} strokeWidth={2} />
          <text x={x} y={y + 5} textAnchor="middle" fill={T.accent2} fontSize={9} fontFamily="monospace">ROOT</text>
          {entries.map((child, i) => {
            const cx = x - (totalW / 2) + (i + 0.5) * (totalW / entries.length);
            return <g key={child.char}><line x1={x} y1={y + 16} x2={cx} y2={y + 50} stroke={T.dim} strokeWidth={1.5} />{renderNode(child, cx, y + 66, spread * 0.5, [child.char])}</g>;
          })}
        </g>
      );
    }
    const fullPath = path;
    const isHL = hlPath.join("") === fullPath.join("") || (hlPath.length > 0 && fullPath.join("").startsWith(hlPath.join("")) && hlPath.length >= fullPath.length);
    const isHLPath = hlPath.includes(node.char) && fullPath.every((c, i) => hlPath[i] === c);
    const c = isHLPath ? T.accent3 : node.isEnd ? T.accent4 : T.border;
    const entries = Object.values(node.children);
    const totalW = Math.max(entries.length * 50, 50);
    return (
      <g>
        <circle cx={x} cy={y} r={16} fill={c + "33"} stroke={c} strokeWidth={2} style={{ transition: "all .3s" }} />
        <text x={x} y={y + 5} textAnchor="middle" fill={isHLPath ? c : T.text} fontSize={13} fontWeight={800} fontFamily="monospace">{node.char}</text>
        {node.isEnd && <circle cx={x + 12} cy={y - 12} r={4} fill={T.accent4} />}
        {entries.map((child, i) => {
          const cx = x - (totalW / 2) + (i + 0.5) * (totalW / entries.length);
          const cy = y + 50;
          return (
            <g key={child.char}>
              <line x1={x} y1={y + 16} x2={cx} y2={cy - 16} stroke={T.dim} strokeWidth={1.5} />
              {renderNode(child, cx, cy, spread * 0.5, [...path, child.char])}
            </g>
          );
        })}
      </g>
    );
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Trie (Prefix Tree)" badge="Autocomplete · Spell check">
          <div style={{ background: "#03030a", borderRadius: 10, border: `1px solid ${T.border}`, overflow: "auto" }}>
            <svg width="100%" viewBox="0 0 400 280">{renderNode(trie, 200, 30, 80)}</svg>
          </div>
          <div style={{ fontSize: 10, fontFamily: "monospace", color: T.muted, marginBottom: 8 }}>
            🟢 = end of word · Contains: cat, car, card, care, do, dog
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <Input value={input} onChange={setInput} placeholder="Insert word" onEnter={doInsert} />
            <Input value={searchWord} onChange={setSearchWord} placeholder="Search word" onEnter={doSearch} />
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <Btn onClick={doInsert} disabled={running} color={T.accent4} sm>+ Insert</Btn>
            <Btn onClick={doSearch} disabled={running} color={T.accent} sm>🔍 Search</Btn>
            <Btn onClick={() => { setTrie(mkTrie()); setLog([]); }} disabled={running} color={T.muted} sm>↺ Reset</Btn>
          </div>
        </Section>
        <Log entries={log} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Section title="Python Code">
          <CodePanel codeLine={codeLine} code={`class TrieNode:
    def __init__(self):
        self.children = {}
        self.is_end = False

class Trie:
    def __init__(self):
        self.root = TrieNode()

    def insert(self, word):     # O(m) m=word len
        cur = self.root
        for char in word:
            if char not in cur.children:
                cur.children[char] = TrieNode()
            cur = cur.children[char]
        cur.is_end = True

    def search(self, word):     # O(m)
        cur = self.root
        for char in word:
            if char not in cur.children:
                return False
            cur = cur.children[char]
        return cur.is_end`} />
        </Section>
        <Section title="When to use Trie?" badge="Use cases">
          {["Autocomplete (Google, IDE)", "Spell checker", "IP routing (prefix match)", "Word games (Boggle, Scrabble)", "DNA sequence matching"].map(p => (
            <div key={p} style={{ fontSize: 11, color: T.muted, padding: "3px 0", fontFamily: "monospace" }}>▸ {p}</div>
          ))}
        </Section>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// MAIN APP
// ══════════════════════════════════════════════════════════════════════════════
const TOPICS = [
  { id: "array", label: "Array", icon: "▦", badge: "O(1) access", color: T.accent4, comp: ArrayViz },
  { id: "stack", label: "Stack", icon: "⬆", badge: "LIFO", color: T.accent, comp: StackViz },
  { id: "queue", label: "Queue", icon: "⇥", badge: "FIFO", color: T.accent2, comp: QueueViz },
  { id: "linkedlist", label: "Linked List", icon: "⊷", badge: "Dynamic", color: T.accent3, comp: LinkedListViz },
  { id: "hashtable", label: "Hash Table", icon: "#", badge: "O(1) avg", color: T.accent, comp: HashViz },
  { id: "bst", label: "Binary Search Tree", icon: "🌳", badge: "O(log n)", color: T.accent4, comp: BSTViz },
  { id: "heap", label: "Heap", icon: "△", badge: "Priority", color: T.accent2, comp: HeapViz },
  { id: "sorting", label: "Sorting", icon: "↕", badge: "Bubble/Select/Insert", color: T.accent3, comp: SortingViz },
  { id: "bsearch", label: "Binary Search", icon: "⌕", badge: "O(log n)", color: T.accent, comp: BinarySearchViz },
  { id: "graph", label: "Graph / BFS / DFS", icon: "◎", badge: "Traversal", color: T.accent4, comp: GraphViz },
  { id: "recursion", label: "Recursion", icon: "↻", badge: "Call Stack", color: T.accent2, comp: RecursionViz },
  { id: "trie", label: "Trie", icon: "T", badge: "Prefix Tree", color: T.accent3, comp: TrieViz },
];

export default function App() {
  const [active, setActive] = useState("array");
  const [sideOpen, setSideOpen] = useState(true);
  const topic = TOPICS.find(t => t.id === active);
  const Comp = topic?.comp;

  return (
    <div style={{ minHeight: "100vh", background: T.bg, color: T.text, fontFamily: "'Segoe UI', system-ui, sans-serif", display: "flex" }}>
      <style>{`
        @keyframes popIn { from { transform: scale(0) translateY(-10px); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        @keyframes slideIn { from { transform: translateX(-30px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes slideOut { from { transform: translateX(0); opacity: 1; } to { transform: translateX(30px); opacity: 0; } }
        * { box-sizing: border-box; }
        button { transition: all .2s; }
        button:hover:not(:disabled) { filter: brightness(1.2); transform: translateY(-1px); }
        input { transition: border-color .2s; }
        input:focus { border-color: ${T.accent} !important; }
        ::-webkit-scrollbar { width: 5px; height: 5px; }
        ::-webkit-scrollbar-track { background: ${T.bg}; }
        ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 3px; }
      `}</style>

      {/* Sidebar */}
      <div style={{
        width: sideOpen ? 220 : 52, background: T.panel, borderRight: `1px solid ${T.border}`,
        display: "flex", flexDirection: "column", transition: "width .3s", flexShrink: 0, overflow: "hidden",
      }}>
        {/* Logo */}
        <div style={{ padding: "16px 12px", borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 10, minHeight: 58 }}>
          <div style={{
            width: 30, height: 30, background: T.grad, borderRadius: 8,
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 900, flexShrink: 0,
          }}>D</div>
          {sideOpen && <div>
            <div style={{ fontWeight: 900, fontSize: 13, background: T.grad, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>DSA Studio</div>
            <div style={{ fontSize: 9, color: T.muted, fontFamily: "monospace" }}>A to Z · Python</div>
          </div>}
          <button onClick={() => setSideOpen(p => !p)} style={{ marginLeft: "auto", background: "none", border: "none", color: T.muted, cursor: "pointer", fontSize: 16, padding: 2, flexShrink: 0 }}>
            {sideOpen ? "◀" : "▶"}
          </button>
        </div>

        {/* Nav */}
        <div style={{ flex: 1, overflowY: "auto", padding: "8px 6px" }}>
          {TOPICS.map((t, i) => (
            <button key={t.id} onClick={() => setActive(t.id)} style={{
              width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "8px 8px",
              background: active === t.id ? t.color + "18" : "transparent",
              border: `1px solid ${active === t.id ? t.color : "transparent"}`,
              borderRadius: 8, cursor: "pointer", marginBottom: 3, textAlign: "left",
              animation: `slideIn .3s ease ${i * 0.03}s both`,
            }}>
              <div style={{
                width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center",
                background: active === t.id ? t.color + "33" : T.card, border: `1px solid ${active === t.id ? t.color : T.border}`,
                borderRadius: 7, fontSize: 13, flexShrink: 0, color: active === t.id ? t.color : T.muted,
              }}>{t.icon}</div>
              {sideOpen && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: active === t.id ? t.color : T.text }}>{t.label}</div>
                  <div style={{ fontSize: 9, color: T.muted, fontFamily: "monospace" }}>{t.badge}</div>
                </div>
              )}
            </button>
          ))}
        </div>

        {sideOpen && (
          <div style={{ padding: "10px 12px", borderTop: `1px solid ${T.border}`, fontSize: 10, color: T.muted, fontFamily: "monospace" }}>
            {TOPICS.length} topics · Interactive
          </div>
        )}
      </div>

      {/* Main */}
      <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <div style={{
            width: 40, height: 40, background: topic.color + "22", border: `2px solid ${topic.color}`,
            borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18,
          }}>{topic.icon}</div>
          <div>
            <div style={{ fontWeight: 900, fontSize: 20, color: topic.color }}>{topic.label}</div>
            <div style={{ fontSize: 12, color: T.muted, fontFamily: "monospace" }}>Interactive Visualizer · Python Implementation</div>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
            {TOPICS.map(t => (
              <button key={t.id} onClick={() => setActive(t.id)} title={t.label} style={{
                width: 8, height: 8, borderRadius: "50%", border: "none", cursor: "pointer",
                background: active === t.id ? t.color : T.border, padding: 0, transition: "all .2s",
              }} />
            ))}
          </div>
        </div>

        {Comp && <Comp key={active} />}
      </div>
    </div>
  );
}