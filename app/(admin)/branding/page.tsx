"use client";
import SectionShell from "@/components/editor/SectionShell";
import { ImageField, TextArea, TextField } from "@/components/editor/fields";

export default function BrandingPage() {
  return (
    <SectionShell
      section="branding"
      title="Branding & images"
      description="Logo, favicon and the two profile photos. Upload a new image or paste a link — leave empty to keep the image that ships with the code."
    >
      {({ data, update }) => (
        <>
          <div className="card">
            <h2 className="card-title">Photos</h2>
            <p className="card-desc">The hero photo sits in the orbit portal; the about photo is in the &quot;Who I am&quot; section.</p>
            <div className="grid grid-2">
              <ImageField label="Hero section photo" hint="tall portrait works best" value={data.heroImageUrl} onChange={(v) => update({ heroImageUrl: v })} />
              <ImageField label="About section photo" hint="landscape, ~16:9" value={data.aboutImageUrl} onChange={(v) => update({ aboutImageUrl: v })} />
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Logo & favicon</h2>
            <p className="card-desc">The logo is used in the navbar, mobile top bar and footer. The favicon is the browser-tab icon (square PNG, 512×512 recommended).</p>
            <div className="grid grid-2">
              <ImageField label="Logo" value={data.logoUrl} onChange={(v) => update({ logoUrl: v })} />
              <ImageField label="Favicon" value={data.faviconUrl} onChange={(v) => update({ faviconUrl: v })} />
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Browser tab & search</h2>
            <p className="card-desc">Shown in the browser tab and in Google / link previews.</p>
            <div className="grid">
              <TextField label="Site title" value={data.siteTitle} onChange={(v) => update({ siteTitle: v })} />
              <TextArea label="Site description" value={data.siteDescription} onChange={(v) => update({ siteDescription: v })} rows={2} />
            </div>
          </div>
        </>
      )}
    </SectionShell>
  );
}
