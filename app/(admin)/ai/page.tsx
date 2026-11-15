"use client";
import { useState } from "react";
import { Send, Trash2 } from "lucide-react";
import SectionShell from "@/components/editor/SectionShell";
import { useSectionData } from "@/components/editor/useSection";
import { ItemList, Select, TextArea, TextField, Toggle, newId } from "@/components/editor/fields";
import type { AiContextItem } from "@/lib/content/types";

type Msg = { role: "user" | "assistant"; content: string };

function TestChat({ projects }: { projects: { id: string; name: string }[] }) {
  const [scope, setScope] = useState("general");
  const [history, setHistory] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const message = input.trim();
    if (!message || busy) return;
    setInput("");
    setBusy(true);
    const next: Msg[] = [...history, { role: "user", content: message }];
    setHistory(next);
    try {
      const res = await fetch("/api/ai/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: scope === "general" ? "general" : "project",
          projectId: scope === "general" ? undefined : scope,
          history,
          message,
        }),
      });
      const json = await res.json();
      setHistory([...next, { role: "assistant", content: json.reply ?? json.error }]);
    } catch {
      setHistory([...next, { role: "assistant", content: "Request failed." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <div className="row" style={{ marginBottom: 10 }}>
        <h2 className="card-title" style={{ margin: 0 }}>Test the AI</h2>
        <span className="spacer" />
        <select className="select" style={{ width: "auto" }} value={scope} onChange={(e) => { setScope(e.target.value); setHistory([]); }}>
          <option value="general">General assistant</option>
          {projects.map((p) => <option key={p.id} value={p.id}>Project: {p.name}</option>)}
        </select>
        <button className="btn btn-ghost btn-icon" title="Clear" onClick={() => setHistory([])}><Trash2 size={14} /></button>
      </div>
      <p className="card-desc">Uses the portfolio&apos;s real chat with the <b>saved</b> content — save first, then ask.</p>
      <div className="chat">
        {!history.length && <div className="empty">Ask something you just added, e.g. &quot;What is he learning right now?&quot;</div>}
        {history.map((m, i) => <div key={i} className={`bubble ${m.role === "user" ? "user" : "bot"}`}>{m.content}</div>)}
        {busy && <div className="bubble bot muted"><span className="loader-inline"><span className="loader-ring loader-ring-sm" aria-hidden /> Thinking</span></div>}
      </div>
      <form className="input-row" onSubmit={send}>
        <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask the assistant…" />
        <button className="btn btn-primary" disabled={busy || !input.trim()}><Send size={14} /></button>
      </form>
    </div>
  );
}

export default function AiPage() {
  const projects = useSectionData("projects");
  const projectOptions = (projects ?? []).map((p) => ({ id: p.id, name: p.name }));

  return (
    <SectionShell
      section="ai"
      title="AI brain"
      description={
        <>
          Extra knowledge for the chat assistant. Everything you edit elsewhere (profile, skills, projects, education) is
          already included automatically. The safety rules (no GPAs unless asked, no source code, honest scope) stay locked in code.
        </>
      }
    >
      {({ data, update }) => (
        <>
          <div className="card">
            <h2 className="card-title">Extra context</h2>
            <p className="card-desc">Facts the AI should know. Scope “General” = main assistant; pick a project to add it to that project&apos;s chat only.</p>
            <ItemList<AiContextItem>
              items={data.context}
              onChange={(context) => update({ context })}
              addLabel="Add context"
              empty="No extra context yet."
              create={() => ({ id: newId("ctx"), title: "", content: "", scope: "general", enabled: true })}
              title={(c) => c.title || c.content.slice(0, 60) || "Untitled"}
              subtitle={(c) => (c.scope === "general" ? "general" : projectOptions.find((p) => p.id === c.scope)?.name ?? c.scope)}
              badges={(c) => <span className={`badge ${c.enabled ? "on" : "off"}`}>{c.enabled ? "on" : "off"}</span>}
              render={(c, upd) => (
                <div className="grid grid-2">
                  <TextField label="Title" hint="optional" value={c.title} onChange={(v) => upd({ title: v })} placeholder="Currently learning" />
                  <Select
                    label="Scope"
                    value={c.scope}
                    onChange={(v) => upd({ scope: v })}
                    options={[{ value: "general", label: "General assistant" }, ...projectOptions.map((p) => ({ value: p.id, label: `Project: ${p.name}` }))]}
                  />
                  <TextArea className="span-2" label="Content" value={c.content} onChange={(v) => upd({ content: v })} rows={4} placeholder="He is currently learning Rust and building a CLI tool…" />
                  <Toggle label="Enabled" checked={c.enabled} onChange={(v) => upd({ enabled: v })} />
                </div>
              )}
            />
          </div>

          <div className="card">
            <h2 className="card-title">Tone & style notes</h2>
            <p className="card-desc">Optional. Appended after the built-in rules and can never override them.</p>
            <TextArea label="" value={data.toneNotes} onChange={(v) => update({ toneNotes: v })} rows={3} placeholder="Be a bit more playful. Mention he's open to remote roles when relevant." />
          </div>

          <TestChat projects={projectOptions} />
        </>
      )}
    </SectionShell>
  );
}
