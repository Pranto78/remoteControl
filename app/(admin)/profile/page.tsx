"use client";
import SectionShell from "@/components/editor/SectionShell";
import { ColorField, IconPicker, ItemList, Select, StringList, TextArea, TextField, newId } from "@/components/editor/fields";
import { resolveIcon } from "@/lib/icons";
import type { Hobby, Profile } from "@/lib/content/types";

const THEME_KEYS = ["cyan", "violet", "green", "steel", "ice"];
type HobbyRow = Hobby & { id: string };

export default function ProfilePage() {
  return (
    <SectionShell
      section="profile"
      title="Profile & hobbies"
      description="Your name, role, contact links and hobbies. Used across the hero, about, contact, footer and by the AI."
    >
      {({ data, update }) => {
        const f = (k: keyof Profile, label: string, hint?: string) => (
          <TextField label={label} hint={hint} value={data[k] as string} onChange={(v) => update({ [k]: v } as Partial<Profile>)} />
        );
        // ItemList needs ids; hobbies are stored without them.
        const hobbies: HobbyRow[] = data.hobbies.map((h, i) => ({ ...h, id: `hobby-${i}` }));
        return (
          <>
            <div className="card">
              <h2 className="card-title">Identity</h2>
              <div className="grid grid-2" style={{ marginTop: 12 }}>
                {f("name", "Full name")}
                {f("role", "Role / title")}
                {f("company", "Company")}
                {f("companyUrl", "Company website")}
                {f("team", "Team", "AI only")}
                {f("empId", "Employee ID", "AI only — never sent to the browser")}
                {f("location", "Location")}
                {f("cv", "CV link", "View CV button")}
              </div>
            </div>

            <div className="card">
              <h2 className="card-title">Contact & social</h2>
              <p className="card-desc">Clear a social link to hide its button.</p>
              <div className="grid grid-2">
                {f("email", "Email")}
                {f("emailAlt", "Alternative email", "AI only")}
                {f("phone", "Phone")}
                {f("linkedin", "LinkedIn")}
                {f("github", "GitHub")}
                {f("instagram", "Instagram")}
                {f("facebook", "Facebook")}
                {f("oldPortfolio", "Old portfolio")}
              </div>
            </div>

            <div className="card">
              <h2 className="card-title">Hobbies</h2>
              <p className="card-desc">Chips in the About section. Color can follow the theme (cyan, violet…) or be any custom color.</p>
              <ItemList<HobbyRow>
                items={hobbies}
                onChange={(rows) => update({ hobbies: rows.map(({ label, icon, color }) => ({ label, icon, color })) })}
                addLabel="Add hobby"
                create={() => ({ id: newId("hobby"), label: "New hobby", icon: "LuSparkles", color: "cyan" })}
                title={(h) => {
                  const Icon = resolveIcon(h.icon);
                  return <span className="row" style={{ gap: 8, display: "inline-flex" }}>{Icon && <Icon size={15} />} {h.label || "Untitled"}</span>;
                }}
                render={(h, set) => (
                  <div className="grid grid-3">
                    <TextField label="Label" value={h.label} onChange={(v) => set({ label: v })} />
                    <IconPicker label="Icon" set="general" value={h.icon} onChange={(v) => set({ icon: v })} />
                    <div className="field">
                      <Select
                        label="Hover color"
                        value={THEME_KEYS.includes(h.color) ? h.color : "custom"}
                        onChange={(v) => set({ color: v === "custom" ? "#A78BFA" : v })}
                        options={[...THEME_KEYS.map((k) => ({ value: k, label: `Theme: ${k}` })), { value: "custom", label: "Custom color" }]}
                      />
                      {!THEME_KEYS.includes(h.color) && <ColorField label="" value={h.color} onChange={(v) => set({ color: v })} />}
                    </div>
                  </div>
                )}
              />
            </div>

            <div className="card">
              <h2 className="card-title">About you (AI knowledge)</h2>
              <p className="card-desc">Not shown on the page — the AI assistant uses these to answer visitors.</p>
              <div className="grid">
                <TextArea label="Languages" value={data.languages} onChange={(v) => update({ languages: v })} rows={2} />
                <TextArea label="Interests" value={data.interests} onChange={(v) => update({ interests: v })} />
                <TextArea label="Personality" value={data.personality} onChange={(v) => update({ personality: v })} />
                <StringList label="Travel bucket list" values={data.bucketList} onChange={(v) => update({ bucketList: v })} addLabel="Add place" />
              </div>
            </div>
          </>
        );
      }}
    </SectionShell>
  );
}
