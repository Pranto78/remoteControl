"use client";
import { resolveIcon } from "@/lib/icons";
import type { SkillItem } from "@/lib/content/types";

/** Same fallback order as the portfolio: registry icon → uploaded image → monogram.
 *  Sits on a dark chip so brand colors look as they do on the (dark) portfolio, in both themes. */
export default function SkillBadge({ skill, size = 18 }: { skill: SkillItem; size?: number }) {
  const Icon = resolveIcon(skill.icon);
  let inner;
  if (Icon) inner = <Icon size={size} color={skill.color} />;
  else if (skill.iconUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    inner = <img src={skill.iconUrl} alt="" width={size} height={size} style={{ objectFit: "contain" }} />;
  } else {
    inner = (
      <span className="mono" style={{ fontWeight: 700, fontSize: size * 0.6, color: skill.color }}>
        {skill.mono || skill.name.slice(0, 2).toUpperCase()}
      </span>
    );
  }
  return (
    <span className="skill-badge" style={{ width: size + 10, height: size + 10 }}>
      {inner}
    </span>
  );
}
