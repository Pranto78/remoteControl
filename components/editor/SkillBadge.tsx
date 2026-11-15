"use client";
import { resolveIcon } from "@/lib/icons";
import type { SkillItem } from "@/lib/content/types";

/** Same fallback order as the portfolio: registry icon → uploaded image → monogram. */
export default function SkillBadge({ skill, size = 18 }: { skill: SkillItem; size?: number }) {
  const Icon = resolveIcon(skill.icon);
  if (Icon) return <Icon size={size} color={skill.color} />;
  if (skill.iconUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={skill.iconUrl} alt="" width={size} height={size} style={{ objectFit: "contain" }} />;
  }
  return (
    <span className="mono" style={{ fontWeight: 700, fontSize: size * 0.6, color: skill.color }}>
      {skill.mono || skill.name.slice(0, 2).toUpperCase()}
    </span>
  );
}
