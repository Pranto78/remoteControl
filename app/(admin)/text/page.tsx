"use client";
import SectionShell from "@/components/editor/SectionShell";
import { CollapsibleCard, IconPicker, ItemList, StringList, TextArea, TextField, newId } from "@/components/editor/fields";
import type { InfoRow, SiteText, Stat } from "@/lib/content/types";

type StatRow = Stat & { id: string };
type InfoRowItem = InfoRow & { id: string };

const TOKENS = "Tokens: {name} {role} {company} {location} {year}";

export default function TextPage() {
  return (
    <SectionShell
      section="text"
      title="Section texts"
      description="Every heading, label and paragraph on the page. Leave the AI-only details to Profile."
    >
      {({ data, update }) => {
        const sub = <K extends keyof SiteText>(k: K, patch: Partial<SiteText[K]>) =>
          update({ [k]: { ...(data[k] as object), ...patch } } as Partial<SiteText>);
        const headingCard = (k: "skills" | "education" | "contact", title: string) => (
          <CollapsibleCard title={title} description="Eyebrow and heading of the section." summary={data[k].heading || "Not set"}>
            <div className="grid grid-2">
              <TextField label="Eyebrow (small label)" value={data[k].eyebrow} onChange={(v) => sub(k, { eyebrow: v })} />
              <TextField label="Heading" value={data[k].heading} onChange={(v) => sub(k, { heading: v })} />
            </div>
          </CollapsibleCard>
        );
        const stats: StatRow[] = data.hero.stats.map((s, i) => ({ ...s, id: `stat-${i}` }));
        const rows: InfoRowItem[] = data.about.infoRows.map((r, i) => ({ ...r, id: `row-${i}` }));

        return (
          <>
            <CollapsibleCard
              title="Navigation labels"
              description="Menu text for each section (the sections themselves are fixed)."
              summary={`${data.nav.length} labels`}
              defaultOpen
            >
              <div className="grid grid-3">
                {data.nav.map((n, i) => (
                  <TextField
                    key={n.id}
                    label={`#${n.id}`}
                    value={n.label}
                    onChange={(v) => update({ nav: data.nav.map((x, j) => (j === i ? { ...x, label: v } : x)) })}
                  />
                ))}
              </div>
            </CollapsibleCard>

            <CollapsibleCard
              title="Hero"
              description={<>Lines are typed one after another. &quot;Hello, I&apos;m X&quot; / &quot;I&apos;m X&quot; → X gets the gradient.</>}
              summary={data.hero.introWithGreeting[0] || "No lines"}
            >
              <div className="grid grid-2">
                <StringList label="Typed lines (after Good morning/afternoon/evening)" values={data.hero.introWithGreeting} onChange={(v) => sub("hero", { introWithGreeting: v })} addLabel="Add line" />
                <StringList label="Typed lines (late night, no greeting)" values={data.hero.introDirect} onChange={(v) => sub("hero", { introDirect: v })} addLabel="Add line" />
                <TextArea className="span-2" label="Tagline" value={data.hero.tagline} onChange={(v) => sub("hero", { tagline: v })} rows={2} />
                <TextField label="Status pill" value={data.hero.statusLabel} onChange={(v) => sub("hero", { statusLabel: v })} />
                <div />
                <TextField label="Primary button" value={data.hero.primaryCta} onChange={(v) => sub("hero", { primaryCta: v })} />
                <TextField label="CV button" value={data.hero.secondaryCta} onChange={(v) => sub("hero", { secondaryCta: v })} />
              </div>
              <div style={{ marginTop: 16 }}>
                <span className="label" style={{ marginBottom: 8, display: "block" }}>Stats</span>
                <ItemList<StatRow>
                  items={stats}
                  onChange={(r) => sub("hero", { stats: r.map(({ value, label }) => ({ value, label })) })}
                  addLabel="Add stat"
                  create={() => ({ id: newId("stat"), value: "10+", label: "new stat" })}
                  title={(s) => s.value}
                  subtitle={(s) => s.label}
                  render={(s, set) => (
                    <div className="grid grid-2">
                      <TextField label="Value" value={s.value} onChange={(v) => set({ value: v })} />
                      <TextField label="Label" value={s.label} onChange={(v) => set({ label: v })} />
                    </div>
                  )}
                />
              </div>
            </CollapsibleCard>

            <CollapsibleCard title="About" description="Heading, bio, info rows and sub-titles." summary={data.about.heading || "Not set"}>
              <div className="grid grid-2">
                <TextField label="Eyebrow" value={data.about.eyebrow} onChange={(v) => sub("about", { eyebrow: v })} />
                <TextField label="Heading" value={data.about.heading} onChange={(v) => sub("about", { heading: v })} />
                <TextArea className="span-2" label="Bio" hint={`${TOKENS} — {company} becomes a link`} value={data.about.bio} onChange={(v) => sub("about", { bio: v })} rows={5} />
                <TextField label="Hobbies title" value={data.about.hobbiesTitle} onChange={(v) => sub("about", { hobbiesTitle: v })} />
                <TextField label="Personal projects title" value={data.about.personalProjectsTitle} onChange={(v) => sub("about", { personalProjectsTitle: v })} />
              </div>
              <div style={{ marginTop: 16 }}>
                <span className="label" style={{ marginBottom: 8, display: "block" }}>Info rows <span className="hint">{TOKENS}</span></span>
                <ItemList<InfoRowItem>
                  items={rows}
                  onChange={(r) => sub("about", { infoRows: r.map(({ icon, label }) => ({ icon, label })) })}
                  addLabel="Add row"
                  create={() => ({ id: newId("row"), icon: "LuStar", label: "New row" })}
                  title={(r) => r.label}
                  render={(r, set) => (
                    <div className="grid grid-2">
                      <IconPicker label="Icon" set="general" value={r.icon} onChange={(v) => set({ icon: v })} />
                      <TextField label="Text" value={r.label} onChange={(v) => set({ label: v })} />
                    </div>
                  )}
                />
              </div>
            </CollapsibleCard>

            {headingCard("skills", "Skills")}

            <CollapsibleCard title="Projects" description="Heading, Ask-AI button and drag hint." summary={data.projects.heading || "Not set"}>
              <div className="grid grid-2">
                <TextField label="Eyebrow" value={data.projects.eyebrow} onChange={(v) => sub("projects", { eyebrow: v })} />
                <TextField label="Heading" value={data.projects.heading} onChange={(v) => sub("projects", { heading: v })} />
                <TextField label="Ask-AI button" value={data.projects.askAiCta} onChange={(v) => sub("projects", { askAiCta: v })} />
                <TextField label="Drag hint" value={data.projects.dragHint} onChange={(v) => sub("projects", { dragHint: v })} />
              </div>
            </CollapsibleCard>

            {headingCard("education", "Education")}
            {headingCard("contact", "Contact")}

            <CollapsibleCard title="Footer" description="Tagline and copyright line." summary={data.footer.tagline || "Not set"}>
              <div className="grid grid-2">
                <TextField label="Tagline" value={data.footer.tagline} onChange={(v) => sub("footer", { tagline: v })} />
                <TextField label="Copyright" hint={TOKENS} value={data.footer.copyright} onChange={(v) => sub("footer", { copyright: v })} />
              </div>
            </CollapsibleCard>
          </>
        );
      }}
    </SectionShell>
  );
}
