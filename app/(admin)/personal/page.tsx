"use client";
import SectionShell from "@/components/editor/SectionShell";
import { ItemList, TextArea, TextField, newId } from "@/components/editor/fields";
import type { PersonalProject } from "@/lib/content/types";

export default function PersonalPage() {
  return (
    <SectionShell
      section="personal"
      title="Personal projects"
      description="The small cards under your photo in the About section. Leave a link empty to hide its icon."
    >
      {({ data, set }) => (
        <ItemList<PersonalProject>
          items={data}
          onChange={set}
          addLabel="Add personal project"
          create={() => ({ id: newId("personal"), name: "New project", desc: "", github: "", live: "" })}
          title={(p) => p.name || "Untitled"}
          subtitle={(p) => (p.live ? "live" : "")}
          render={(p, upd) => (
            <div className="grid grid-2">
              <TextField label="Name" value={p.name} onChange={(v) => upd({ name: v })} />
              <div />
              <TextArea className="span-2" label="Short description" value={p.desc} onChange={(v) => upd({ desc: v })} rows={2} />
              <TextField label="GitHub link" value={p.github} onChange={(v) => upd({ github: v })} placeholder="https://github.com/…" />
              <TextField label="Live link" value={p.live} onChange={(v) => upd({ live: v })} placeholder="https://…" />
            </div>
          )}
        />
      )}
    </SectionShell>
  );
}
