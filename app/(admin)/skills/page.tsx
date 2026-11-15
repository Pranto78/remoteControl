"use client";
import SectionShell from "@/components/editor/SectionShell";
import SkillBadge from "@/components/editor/SkillBadge";
import { ColorField, IconPicker, ImageField, ItemList, TextArea, TextField, Toggle, newId } from "@/components/editor/fields";
import type { SkillItem } from "@/lib/content/types";

export default function SkillsPage() {
  return (
    <SectionShell
      section="skills"
      title="Skills"
      description="The Skills marquee, in this order. Every skill is also selectable as a logo on project cards — untick “Show in Skills section” for project-only logos."
    >
      {({ data, set }) => (
        <ItemList<SkillItem>
          items={data}
          onChange={set}
          addLabel="Add skill"
          create={() => ({
            id: newId("skill"), name: "New skill", icon: "", iconUrl: "", mono: "", color: "#B3CFE5",
            note: "", showInSkills: true,
          })}
          title={(s) => (
            <span className="row" style={{ gap: 10, display: "inline-flex" }}>
              <SkillBadge skill={s} /> {s.name || "Untitled"}
            </span>
          )}
          badges={(s) => (s.showInSkills ? null : <span className="badge off">projects only</span>)}
          render={(s, upd) => (
            <div className="grid grid-2">
              <TextField label="Name" value={s.name} onChange={(v) => upd({ name: v })} />
              <ColorField label="Brand color" value={s.color} onChange={(v) => upd({ color: v })} />
              <IconPicker label="Logo (built-in icon)" set="tech" value={s.icon} onChange={(v) => upd({ icon: v })} />
              <TextField label="Letters fallback" hint="used if no icon/image" value={s.mono} onChange={(v) => upd({ mono: v.slice(0, 3) })} placeholder="NW" />
              {!s.icon && (
                <div className="span-2">
                  <ImageField small label="…or upload a logo image" hint="used when no built-in icon is picked" fallbackNote="none" value={s.iconUrl} onChange={(v) => upd({ iconUrl: v })} />
                </div>
              )}
              <TextArea className="span-2" label="Hover note" hint="typed out when visitors hover the tile" value={s.note} onChange={(v) => upd({ note: v })} rows={2} />
              <Toggle label="Show in Skills section" checked={s.showInSkills} onChange={(v) => upd({ showInSkills: v })} />
              <span className="hint mono">id: {s.id}</span>
            </div>
          )}
        />
      )}
    </SectionShell>
  );
}
