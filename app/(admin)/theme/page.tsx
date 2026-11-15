"use client";
import type { CSSProperties } from "react";
import SectionShell from "@/components/editor/SectionShell";
import { ColorField } from "@/components/editor/fields";
import type { ThemeColors } from "@/lib/content/types";

const GROUPS: { title: string; desc: string; keys: [keyof ThemeColors, string, string][] }[] = [
  {
    title: "Buttons & active states",
    desc: "Primary/secondary buttons, the active nav pill, section titles, gradient text and lines.",
    keys: [
      ["steel", "Steel", "main accent · primary button start"],
      ["deep", "Deep", "primary button end"],
      ["fillMid", "Button middle", "primary button gradient middle"],
      ["navy", "Navy", "button shadows / darkest accent"],
      ["ice", "Ice", "light accent · gradient start · links"],
      ["gradMid", "Gradient middle", "ice → steel gradient"],
      ["snow", "Snow", "highlights on buttons"],
    ],
  },
  {
    title: "Neon accents",
    desc: "Glows, icons, eyebrows, chips and hover effects.",
    keys: [
      ["cyan", "Cyan", "primary glow"],
      ["violet", "Violet", "secondary glow"],
      ["green", "Green", "status dot & success"],
    ],
  },
  {
    title: "Text & surfaces",
    desc: "Typography and card backgrounds.",
    keys: [
      ["heading", "Headings", ""],
      ["text", "Body text", ""],
      ["muted", "Muted text", "descriptions, labels"],
      ["bgSoft", "Cards", "card / panel background"],
    ],
  },
];

function Preview({ t }: { t: ThemeColors }) {
  const grad = `linear-gradient(135deg, ${t.ice} 0%, ${t.gradMid} 50%, ${t.steel} 100%)`;
  const fill = `linear-gradient(135deg, ${t.steel} 0%, ${t.fillMid} 45%, ${t.deep} 100%)`;
  const btn: CSSProperties = { padding: "10px 18px", borderRadius: 11, fontWeight: 600, fontSize: 13, border: "1px solid" };
  return (
    <div style={{ background: "#0A0E14", borderRadius: 12, padding: 22, border: "1px solid rgba(255,255,255,0.08)" }}>
      <div style={{ fontFamily: "monospace", fontSize: 11, letterSpacing: 3, color: t.ice, marginBottom: 6 }}>WORK</div>
      <div style={{ fontSize: 26, fontWeight: 700, color: t.heading }}>
        Hello, I&apos;m <span style={{ background: grad, WebkitBackgroundClip: "text", color: "transparent" }}>Fahim</span>
      </div>
      <p style={{ color: t.muted, margin: "6px 0 16px", fontSize: 13 }}>Muted description text sits here.</p>
      <div className="row" style={{ marginBottom: 16 }}>
        <button style={{ ...btn, background: fill, color: "#fff", borderColor: `${t.ice}24`, boxShadow: `0 2px 6px ${t.navy}73` }}>Primary</button>
        <button style={{ ...btn, background: `${t.deep}38`, color: t.text, borderColor: `${t.ice}33` }}>Secondary</button>
        <span style={{ ...btn, background: `${t.steel}42`, color: t.heading, borderColor: `${t.ice}66` }}>Active nav</span>
      </div>
      <div style={{ background: t.bgSoft, border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: 16, boxShadow: `0 0 30px ${t.violet}22` }}>
        <div style={{ fontFamily: "monospace", fontSize: 11, color: t.cyan }}>Telehealth Mobile</div>
        <div style={{ color: t.heading, fontWeight: 700, margin: "4px 0" }}>Project card</div>
        <div style={{ color: t.text, fontSize: 12.5 }}>
          <span style={{ color: t.violet }}>↗</span> Highlight bullet text
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <span style={{ width: 8, height: 8, borderRadius: 9, background: t.green, boxShadow: `0 0 10px ${t.green}` }} />
          <span style={{ color: t.muted, fontSize: 12 }}>Available</span>
        </div>
      </div>
      <div style={{ height: 3, borderRadius: 3, background: grad, marginTop: 16, opacity: 0.6 }} />
    </div>
  );
}

export default function ThemePage() {
  return (
    <SectionShell
      section="theme"
      title="Theme colors"
      description={
        <>
          Change every accent, button and text color on the portfolio. The <b>space background</b> (starfield, nebula,
          spaceship and orbit portal) is fixed and not affected.
        </>
      }
    >
      {({ data, update }) => (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.3fr) minmax(0,1fr)", gap: 18, alignItems: "start" }}>
          <div>
            {GROUPS.map((g) => (
              <div className="card" key={g.title}>
                <h2 className="card-title">{g.title}</h2>
                <p className="card-desc">{g.desc}</p>
                <div className="grid grid-2">
                  {g.keys.map(([k, label, hint]) => (
                    <ColorField key={k} label={label} hint={hint} value={data[k]} onChange={(v) => update({ [k]: v } as Partial<ThemeColors>)} />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div style={{ position: "sticky", top: 70 }}>
            <div className="card">
              <h2 className="card-title">Preview</h2>
              <p className="card-desc">Approximate — open the portfolio after saving to see it for real.</p>
              <Preview t={data} />
            </div>
          </div>
        </div>
      )}
    </SectionShell>
  );
}
