"use client";
import SectionShell from "@/components/editor/SectionShell";
import { Globe, Bot } from "lucide-react";
import { ChoiceChip, ItemList, Select, TextArea, TextField, newId, type ChoiceOption } from "@/components/editor/fields";
import type { EducationItem, EducationLevel } from "@/lib/content/types";

const VISIBILITY: ChoiceOption<"site" | "ai">[] = [
  { value: "site", chip: "on site", label: "Show on site", description: "Appears on the portfolio timeline, and the AI knows it.", icon: Globe, tone: "on" },
  { value: "ai", chip: "AI only", label: "AI only", description: "Hidden from the page. The AI can still mention it when asked.", icon: Bot, tone: "off" },
];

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
      description="Timeline entries, top to bottom. Click an entry’s “on site” chip to make it AI-only (the school results work like that today)."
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
          badges={(e, upd) => (
            <ChoiceChip
              placeholder="Change visibility…"
              value={e.showOnSite ? "site" : "ai"}
              options={VISIBILITY}
              onChange={(v) => upd({ showOnSite: v === "site" })}
            />
          )}
          render={(e, upd) => (
            <div className="grid grid-2">
              <TextField label="Degree / course" value={e.title} onChange={(v) => upd({ title: v })} />
              <TextField label="Institution" value={e.institution} onChange={(v) => upd({ institution: v })} />
              <TextField label="Date" value={e.date} onChange={(v) => upd({ date: v })} placeholder="Jun 2025 – Feb 2026" />
              <Select label="Type" value={e.level} onChange={(v) => upd({ level: v })} options={LEVELS} />
              <TextArea className="span-2" label="Note" value={e.note} onChange={(v) => upd({ note: v })} rows={2} />
              <TextField label="Result / GPA" hint="private — AI shares it only when asked" value={e.result} onChange={(v) => upd({ result: v })} />
            </div>
          )}
        />
      )}
    </SectionShell>
  );
}
