"use client";
import SectionShell from "@/components/editor/SectionShell";
import { ItemList, Select, TextArea, TextField, Toggle, newId } from "@/components/editor/fields";
import type { EducationItem, EducationLevel } from "@/lib/content/types";

const LEVELS: { value: EducationLevel; label: string }[] = [
  { value: "university", label: "University / degree" },
  { value: "certification", label: "Certification / course" },
  { value: "college", label: "College (HSC)" },
  { value: "high-school", label: "High school (SSC / JSC)" },
  { value: "elementary", label: "Elementary (PSC)" },
  { value: "other", label: "Other" },
];

export default function EducationPage() {
  return (
    <SectionShell
      section="education"
      title="Education & certifications"
      description="Timeline entries, top to bottom. Untick “Show on site” to keep an entry AI-only (the school results work like that today)."
    >
      {({ data, set }) => (
        <ItemList<EducationItem>
          items={data}
          onChange={set}
          addLabel="Add education / certification"
          create={() => ({
            id: newId("edu"), title: "New entry", institution: "", date: "", note: "", level: "certification",
            showOnSite: true, result: "",
          })}
          title={(e) => e.title || "Untitled"}
          subtitle={(e) => e.institution}
          badges={(e) => <span className={`badge ${e.showOnSite ? "on" : "off"}`}>{e.showOnSite ? "on site" : "AI only"}</span>}
          render={(e, upd) => (
            <div className="grid grid-2">
              <TextField label="Degree / course" value={e.title} onChange={(v) => upd({ title: v })} />
              <TextField label="Institution" value={e.institution} onChange={(v) => upd({ institution: v })} />
              <TextField label="Date" value={e.date} onChange={(v) => upd({ date: v })} placeholder="Jun 2025 – Feb 2026" />
              <Select label="Type" value={e.level} onChange={(v) => upd({ level: v })} options={LEVELS} />
              <TextArea className="span-2" label="Note" value={e.note} onChange={(v) => upd({ note: v })} rows={2} />
              <TextField label="Result / GPA" hint="private — AI shares it only when asked" value={e.result} onChange={(v) => upd({ result: v })} />
              <div className="field" style={{ justifyContent: "flex-end" }}>
                <Toggle label="Show on site" checked={e.showOnSite} onChange={(v) => upd({ showOnSite: v })} />
              </div>
            </div>
          )}
        />
      )}
    </SectionShell>
  );
}
