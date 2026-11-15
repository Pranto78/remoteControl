"use client";
import Link from "next/link";
import SectionShell from "@/components/editor/SectionShell";
import SkillBadge from "@/components/editor/SkillBadge";
import Loader from "@/components/Loader";
import { useSectionData } from "@/components/editor/useSection";
import { ItemList, StringList, TextArea, TextField, newId } from "@/components/editor/fields";
import type { ProjectItem, SkillItem } from "@/lib/content/types";

function SkillSelect({ skills, value, onChange }: { skills: SkillItem[] | null; value: string[]; onChange: (v: string[]) => void }) {
  if (!skills) return <Loader inline label="Loading skills" />;
  const byId = new Map(skills.map((s) => [s.id, s]));
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  const missing = value.filter((id) => !byId.has(id));
  return (
    <div className="field">
      <span className="label">
        Tech logos on the card
        <span className="hint">click to select — order of clicking = order shown · <Link href="/skills">manage skills</Link></span>
      </span>
      <div className="chips">
        {skills.map((s) => (
          <button type="button" key={s.id} className={`chip ${value.includes(s.id) ? "selected" : ""}`} onClick={() => toggle(s.id)}>
            <SkillBadge skill={s} size={14} /> {s.name}
            {value.includes(s.id) && <span className="mono" style={{ fontSize: 10, opacity: 0.7 }}>#{value.indexOf(s.id) + 1}</span>}
          </button>
        ))}
      </div>
      {missing.length > 0 && (
        <span className="hint" style={{ color: "var(--warn)" }}>
          Deleted skills still referenced (hidden on the site): {missing.join(", ")}{" "}
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => onChange(value.filter((id) => byId.has(id)))}>remove</button>
        </span>
      )}
    </div>
  );
}

export default function ProjectsPage() {
  const skills = useSectionData("skills");
  return (
    <SectionShell
      section="projects"
      title="Office projects"
      description="Cards in the Projects section. The fields under “AI knowledge” are never shown on the page — the per-project AI chat uses them."
    >
      {({ data, set }) => (
        <ItemList<ProjectItem>
          items={data}
          onChange={set}
          addLabel="Add project"
          create={() => ({
            id: newId("project"), name: "New project", tag: "", blurb: "", highlights: [], stack: [],
            unique: "", stackDetails: "", state: "", auth: "", db: "", extra: "", role: "",
          })}
          title={(p) => p.name || "Untitled"}
          subtitle={(p) => p.tag}
          render={(p, upd) => (
            <>
              <div className="grid grid-2">
                <TextField label="Small label (tag)" value={p.tag} onChange={(v) => upd({ tag: v })} placeholder="Telehealth Mobile" />
                <TextField label="Title" value={p.name} onChange={(v) => upd({ name: v })} />
                <TextArea className="span-2" label="Subtext" value={p.blurb} onChange={(v) => upd({ blurb: v })} rows={2} />
                <div className="span-2">
                  <StringList label="Highlights" hint="2–3 bullets, under ~70 characters each" values={p.highlights} onChange={(v) => upd({ highlights: v })} addLabel="Add highlight" />
                </div>
                <div className="span-2">
                  <SkillSelect skills={skills} value={p.stack} onChange={(v) => upd({ stack: v })} />
                </div>
              </div>
              <h3 style={{ fontSize: 13, margin: "20px 0 0" }}>AI knowledge <span className="hint">(not shown on the page)</span></h3>
              <div className="grid grid-2">
                <TextArea className="span-2" label="What makes it unique" value={p.unique} onChange={(v) => upd({ unique: v })} />
                <TextArea className="span-2" label="Tech stack details" value={p.stackDetails} onChange={(v) => upd({ stackDetails: v })} rows={2} />
                <TextArea label="State management" value={p.state} onChange={(v) => upd({ state: v })} />
                <TextArea label="Auth" value={p.auth} onChange={(v) => upd({ auth: v })} />
                <TextArea label="Database / API" value={p.db} onChange={(v) => upd({ db: v })} />
                <TextArea label="Notable features" value={p.extra} onChange={(v) => upd({ extra: v })} />
                <TextArea className="span-2" label="Your role (what you personally built)" value={p.role} onChange={(v) => upd({ role: v })} rows={4} />
                <span className="hint mono">id: {p.id}</span>
              </div>
            </>
          )}
        />
      )}
    </SectionShell>
  );
}
