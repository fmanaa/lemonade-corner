import { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

// ─── Types ─────────────────────────────────────────────────────────────────

export type SkinTone = "black" | "brown" | "tan" | "hazel" | "yellow" | "beige" | "white";
export type EyeColor = "brown" | "hazel" | "blue" | "green" | "black";
export type HairStyle = "curly" | "pigtails" | "short" | "wavy" | "bun" | "hijab";
export type HairColor = "black" | "brown" | "blonde" | "red";
export type ClothingType = "suit" | "hoodie" | "t-shirt" | "dress";

export interface AvatarConfig {
  skin: SkinTone;
  eyeColor: EyeColor;
  hairStyle: HairStyle;
  hairColor: HairColor;
  clothing: ClothingType;
  glasses: boolean;
}

const DEFAULT_CONFIG: AvatarConfig = {
  skin: "beige",
  eyeColor: "brown",
  hairStyle: "short",
  hairColor: "brown",
  clothing: "t-shirt",
  glasses: false,
};

// ─── Color/style maps ──────────────────────────────────────────────────────

const SKIN_OPTIONS: { key: SkinTone; hex: string; label: string }[] = [
  { key: "black",  hex: "#2D1B00", label: "Black"  },
  { key: "brown",  hex: "#7C4A1E", label: "Brown"  },
  { key: "tan",    hex: "#C68642", label: "Tan"    },
  { key: "hazel",  hex: "#D4956A", label: "Hazel"  },
  { key: "yellow", hex: "#F0C040", label: "Yellow" },
  { key: "beige",  hex: "#F5CBA7", label: "Beige"  },
  { key: "white",  hex: "#FDEBD0", label: "White"  },
];

const EYE_OPTIONS: { key: EyeColor; hex: string; label: string }[] = [
  { key: "brown", hex: "#6B3A2A", label: "Brown" },
  { key: "hazel", hex: "#8B7355", label: "Hazel" },
  { key: "blue",  hex: "#4A90D9", label: "Blue"  },
  { key: "green", hex: "#4A8C5C", label: "Green" },
  { key: "black", hex: "#1A1A1A", label: "Black" },
];

const HAIR_STYLE_OPTIONS: { key: HairStyle; label: string }[] = [
  { key: "short",    label: "Short"    },
  { key: "curly",    label: "Curly"    },
  { key: "wavy",     label: "Long"     },
  { key: "pigtails", label: "Pigtails" },
  { key: "bun",      label: "Bun"      },
  { key: "hijab",    label: "Hijab"    },
];

const HAIR_COLOR_OPTIONS: { key: HairColor; hex: string; label: string }[] = [
  { key: "black",  hex: "#1A1A1A", label: "Black"  },
  { key: "brown",  hex: "#6B3A2A", label: "Brown"  },
  { key: "blonde", hex: "#E8C547", label: "Blonde" },
  { key: "red",    hex: "#C0392B", label: "Red"    },
];

const CLOTHING_OPTIONS: { key: ClothingType; label: string }[] = [
  { key: "t-shirt", label: "T-Shirt" },
  { key: "hoodie",  label: "Hoodie"  },
  { key: "suit",    label: "Suit"    },
  { key: "dress",   label: "Dress"   },
];

const CLOTHING_COLOR_MAP: Record<ClothingType, string> = {
  "t-shirt": "#3498DB",
  hoodie:    "#E74C3C",
  suit:      "#2C3E50",
  dress:     "#9B59B6",
};

const BROW_COLOR_MAP: Record<HairColor, string> = {
  black:  "#1A1A1A",
  brown:  "#4A2810",
  blonde: "#8B6914",
  red:    "#7B1A14",
};

// ─── SVG builder ──────────────────────────────────────────────────────────

function darken(hex: string, amount = 25): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = Math.max(0, (n >> 16) - amount);
  const g = Math.max(0, ((n >> 8) & 0xff) - amount);
  const b = Math.max(0, (n & 0xff) - amount);
  return `#${[r, g, b].map(v => v.toString(16).padStart(2, "0")).join("")}`;
}

function buildEyeSvg(cx: number, cy: number, irisHex: string): string {
  return `
    <circle cx="${cx}" cy="${cy}" r="8.5" fill="white"/>
    <circle cx="${cx}" cy="${cy}" r="5.5" fill="${irisHex}"/>
    <circle cx="${cx}" cy="${cy}" r="2.8" fill="#111"/>
    <circle cx="${cx + 1.8}" cy="${cy - 1.8}" r="1.4" fill="white"/>`;
}

function buildGlassesSvg(): string {
  // Eyes at (82,98) and (118,98). Lenses centred exactly on eyes.
  // Left lens:  x=70–94  (centre 82),  y=90–106 (centre 98)
  // Right lens: x=106–130 (centre 118), y=90–106 (centre 98)
  return `
    <rect x="70"  y="90" width="24" height="16" rx="8" fill="rgba(0,0,0,0.08)" stroke="#444" stroke-width="1.8"/>
    <rect x="106" y="90" width="24" height="16" rx="8" fill="rgba(0,0,0,0.08)" stroke="#444" stroke-width="1.8"/>
    <line x1="94"  y1="98" x2="106" y2="98" stroke="#444" stroke-width="1.8"/>
    <line x1="48"  y1="98" x2="70"  y2="98" stroke="#444" stroke-width="1.5"/>
    <line x1="130" y1="98" x2="152" y2="98" stroke="#444" stroke-width="1.5"/>`;
}

function buildClothingSvg(type: ClothingType): string {
  const c = CLOTHING_COLOR_MAP[type];
  const cd = darken(c, 20);
  switch (type) {
    case "t-shirt":
      return `
        <path d="M55,220 L55,174 Q64,162 86,158 Q100,154 114,158 Q136,162 145,174 L145,220 Z" fill="${c}"/>
        <path d="M55,174 Q42,170 32,180 L32,220 L55,220 Z" fill="${c}"/>
        <path d="M145,174 Q158,170 168,180 L168,220 L145,220 Z" fill="${c}"/>`;
    case "hoodie":
      return `
        <path d="M52,220 L52,173 Q61,160 84,156 Q100,152 116,156 Q139,160 148,173 L148,220 Z" fill="${c}"/>
        <path d="M52,173 Q38,168 28,180 L28,220 L52,220 Z" fill="${c}"/>
        <path d="M148,173 Q162,168 172,180 L172,220 L148,220 Z" fill="${c}"/>
        <path d="M80,194 Q100,190 120,194 L118,212 Q100,216 82,212 Z" fill="${cd}"/>
        <line x1="93" y1="158" x2="90" y2="200" stroke="rgba(255,255,255,0.75)" stroke-width="2" stroke-linecap="round"/>
        <line x1="107" y1="158" x2="110" y2="200" stroke="rgba(255,255,255,0.75)" stroke-width="2" stroke-linecap="round"/>
        <circle cx="90" cy="202" r="3" fill="rgba(255,255,255,0.85)"/>
        <circle cx="110" cy="202" r="3" fill="rgba(255,255,255,0.85)"/>`;
    case "suit": {
      const shirt = "#F8F8F8";
      const tie   = "#C0392B";
      return `
        <path d="M50,220 L50,172 Q60,159 78,157 L89,164 L100,157 L111,164 L122,157 Q140,159 150,172 L150,220 Z" fill="${c}"/>
        <path d="M50,172 Q36,167 26,178 L26,220 L50,220 Z" fill="${c}"/>
        <path d="M150,172 Q164,167 174,178 L174,220 L150,220 Z" fill="${c}"/>
        <path d="M89,164 L100,157 L111,164 L100,188 Z" fill="${shirt}"/>
        <path d="M97,163 L103,163 L105,188 L100,194 L95,188 Z" fill="${tie}"/>
        <path d="M100,163 L96,170 L98,170 Z" fill="${darken(tie, 15)}"/>
        <path d="M78,157 L89,164 L83,178 L50,175 Z" fill="${cd}"/>
        <path d="M122,157 L111,164 L117,178 L150,175 Z" fill="${cd}"/>`;
    }
    case "dress":
      return `
        <path d="M42,220 L52,172 Q63,159 83,156 Q100,152 117,156 Q137,159 148,172 L158,220 Z" fill="${c}"/>
        <path d="M52,172 Q42,168 36,177 L36,200 L52,200 Z" fill="${c}"/>
        <path d="M148,172 Q158,168 164,177 L164,200 L148,200 Z" fill="${c}"/>
        <path d="M83,156 Q100,162 117,156" stroke="rgba(255,255,255,0.35)" stroke-width="2" fill="none"/>`;
    default:
      return "";
  }
}

function buildHairBackSvg(style: HairStyle, hairHex: string): string {
  // One solid rectangle behind the head. The head circle covers the face area;
  // the hair shows on the sides and spans the full width behind the neck.
  switch (style) {
    case "bun": {
      // Bun sits behind the head — the head circle covers its base and the
      // bun knot peeks out from the top/back.
      const bh = darken(hairHex, 15);
      return `
        <circle cx="100" cy="36" r="16" fill="${hairHex}"/>
        <circle cx="100" cy="33" r="9"  fill="${bh}"/>`;
    }
    case "hijab":
      // Full outer hijab shell drawn behind head — covers sides and drapes below
      return `<path d="M44,100 C72,30 128,30 156,100 L158,158 Q150,172 100,176 Q50,172 42,158 Z" fill="#F06292"/>`;
    case "wavy":
      // Wavy edges on both sides using quadratic bezier curves
      return `<path d="M50,83 L150,83 Q155,104 150,126 Q145,148 150,169 Q155,190 150,212 L50,212 Q45,190 50,169 Q55,148 50,126 Q45,104 50,83 Z" fill="${hairHex}"/>`;
    default:
      return "";
  }
}

function buildHairFrontSvg(style: HairStyle, hairHex: string): string {
  const hd = darken(hairHex, 15);

  // ── Geometry reference ──────────────────────────────────────────────────
  // Head: cx=100, cy=100, r=52
  //   Left side:  (48, 100)   Right side: (152, 100)   Top: (100, 48)
  // Arc over the top: M48,100 A52,52 0 0,0 152,100
  //   sweep=0 → CCW on screen (y-down) → goes UP over the top ✓
  //   sweep=1 → CW on screen            → goes DOWN under the head ✗
  //
  // Head circumference boundary points (r=52, center 100,100):
  //   angle from vertical → (x, y)
  //   ±0°  → (100, 48)         top
  //   ±30° → (74,55)/(126,55)
  //   ±50° → (60,67)/(140,67)
  //   ±70° → (51,82)/(149,82)
  //   ±90° → (48,100)/(152,100) sides

  // All cap-style hairlines use this outer arc + a Q-curve hairline inner edge.
  // sweep=1 → clockwise on screen (y-down SVG) → LEFT→TOP→RIGHT (over the head) ✓
  // sweep=0 → counter-clockwise                → LEFT→BOTTOM→RIGHT (under the head) ✗
  const cap = (innerHairline: string) =>
    `<path d="M48,100 A52,52 0 0,1 152,100 ${innerHairline} Z" fill="${hairHex}"/>`;

  switch (style) {
    // ── Short: temples y≈92, forehead peak y≈66 ──
    case "short":
      return cap("Q138,92 118,78 Q100,66 82,78 Q62,92 48,100");

    // ── Pigtails: cap on top + two hanging strands with hair-tie bands ──
    case "pigtails": {
      const strands = `
        <path d="M46,102 Q34,108 32,122 Q30,148 36,166 Q39,178 44,179 Q49,178 52,166 Q58,148 56,122 Q54,108 46,102 Z" fill="${hairHex}"/>
        <rect x="35" y="114" width="19" height="8" rx="4" fill="${hd}"/>
        <path d="M154,102 Q166,108 168,122 Q170,148 164,166 Q161,178 156,179 Q151,178 148,166 Q142,148 144,122 Q146,108 154,102 Z" fill="${hairHex}"/>
        <rect x="146" y="114" width="19" height="8" rx="4" fill="${hd}"/>`;
      return strands + cap("Q138,92 118,78 Q100,66 82,78 Q62,92 48,100");
    }

    // ── Bun: cap only — bun knot is drawn behind the head in buildHairBackSvg ──
    case "bun":
      return cap("Q138,92 118,78 Q100,66 82,78 Q62,92 48,100");

    // ── Hijab: cap + ear covers + jaw strips + flower pattern (no hair/ears visible) ──
    case "hijab": {
      const hj = "#F06292"; // hijab is always pink
      const hijabCap = `<path d="M48,100 A52,52 0 0,1 152,100 Q138,92 118,78 Q100,66 82,78 Q62,92 48,100 Z" fill="${hj}"/>`;
      // Narrower U-shaped piece: sides cover ears, bottom spans full width across neck
      const frame = `
        <circle cx="47"  cy="104" r="10" fill="${hj}"/>
        <circle cx="153" cy="104" r="10" fill="${hj}"/>
        <path d="M40,100 L54,100 L54,148 L146,148 L146,100 L160,100 L160,175 L40,175 Z" fill="${hj}"/>`;
      // Small 4-petal flower helper
      const fl = (x: number, y: number, s: number) => `
        <ellipse cx="${x}" cy="${y-s}" rx="${+(s*.55).toFixed(1)}" ry="${s}" fill="white" fill-opacity=".55"/>
        <ellipse cx="${x+s}" cy="${y}" rx="${s}" ry="${+(s*.55).toFixed(1)}" fill="white" fill-opacity=".55"/>
        <ellipse cx="${x}" cy="${y+s}" rx="${+(s*.55).toFixed(1)}" ry="${s}" fill="white" fill-opacity=".55"/>
        <ellipse cx="${x-s}" cy="${y}" rx="${s}" ry="${+(s*.55).toFixed(1)}" fill="white" fill-opacity=".55"/>
        <circle  cx="${x}" cy="${y}" r="${+(s*.45).toFixed(1)}" fill="white" fill-opacity=".9"/>`;
      // Flowers: on the cap (above inner hairline) and on the jaw strips
      const flowers =
        fl(100, 57, 5)  + fl(84, 70, 4)  + fl(116, 70, 4) +
        fl(68,  83, 3.5)+ fl(132, 83, 3.5)+
        fl(42, 118, 4)  + fl(158, 118, 4) +
        fl(42, 140, 4)  + fl(158, 140, 4);
      return hijabCap + frame + flowers;
    }

    // ── Wavy: hair body is in buildHairBackSvg; only the cap needed here ──
    case "wavy":
      return cap("Q138,92 118,78 Q100,66 82,78 Q62,92 48,100");

    // ── Curly: base cap + ringlet circles centered AT the head circumference ──
    case "curly": {
      const baseCap = cap("Q138,92 118,78 Q100,66 82,78 Q62,92 48,100");
      const ringlets = `
        <circle cx="51"  cy="82" r="12" fill="${hairHex}"/>
        <circle cx="60"  cy="67" r="13" fill="${hairHex}"/>
        <circle cx="74"  cy="55" r="13" fill="${hairHex}"/>
        <circle cx="100" cy="48" r="14" fill="${hairHex}"/>
        <circle cx="126" cy="55" r="13" fill="${hairHex}"/>
        <circle cx="140" cy="67" r="13" fill="${hairHex}"/>
        <circle cx="149" cy="82" r="12" fill="${hairHex}"/>
        <circle cx="87"  cy="50" r="11" fill="${hd}"/>
        <circle cx="113" cy="50" r="11" fill="${hd}"/>`;
      return baseCap + ringlets;
    }

    default:
      return "";
  }
}

function buildAvatarSvg(cfg: AvatarConfig): string {
  const skinHex = SKIN_OPTIONS.find(s => s.key === cfg.skin)!.hex;
  const eyeHex  = EYE_OPTIONS.find(e => e.key === cfg.eyeColor)!.hex;
  const hairHex = HAIR_COLOR_OPTIONS.find(h => h.key === cfg.hairColor)!.hex;
  const skinDk  = darken(skinHex, 18);
  const browHex = BROW_COLOR_MAP[cfg.hairColor];

  const configComment = `<!-- avatar-config:${JSON.stringify(cfg)} -->`;

  const earsSvg = cfg.hairStyle === "hijab" ? "" :
    `<circle cx="47"  cy="104" r="9" fill="${skinHex}"/>
     <circle cx="153" cy="104" r="9" fill="${skinHex}"/>
     <circle cx="47"  cy="104" r="5" fill="${skinDk}"/>
     <circle cx="153" cy="104" r="5" fill="${skinDk}"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220">
${configComment}
  <rect width="200" height="220" fill="#E8E8E8"/>
  ${buildHairBackSvg(cfg.hairStyle, hairHex)}
  ${buildClothingSvg(cfg.clothing)}
  <rect x="87" y="149" width="26" height="22" rx="3" fill="${skinHex}"/>
  <circle cx="100" cy="100" r="52" fill="${skinHex}"/>
  ${earsSvg}
  ${buildEyeSvg(82, 98, eyeHex)}
  ${buildEyeSvg(118, 98, eyeHex)}
  <path d="M74,87 Q82,83 90,87" stroke="${browHex}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M110,87 Q118,83 126,87" stroke="${browHex}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <circle cx="96"  cy="113" r="2" fill="${skinDk}"/>
  <circle cx="104" cy="113" r="2" fill="${skinDk}"/>
  <path d="M88,122 Q100,134 112,122" stroke="#C0706A" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  ${buildHairFrontSvg(cfg.hairStyle, hairHex)}
  ${cfg.glasses ? buildGlassesSvg() : ""}
</svg>`;
}

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function parseConfigFromValue(value: string): AvatarConfig | null {
  try {
    const match = decodeURIComponent(value).match(/<!-- avatar-config:(.+?) -->/);
    if (match) return JSON.parse(match[1]) as AvatarConfig;
  } catch {
    // ignore
  }
  return null;
}

// ─── UI sub-components ─────────────────────────────────────────────────────

function ColorSwatch({
  hex, label, selected, onClick,
}: { hex: string; label: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      title={label}
      onClick={onClick}
      className={cn(
        "h-7 w-7 rounded-full border-2 transition-all shrink-0",
        selected ? "border-primary ring-2 ring-primary ring-offset-1 scale-110" : "border-transparent hover:border-border hover:scale-105"
      )}
      style={{ backgroundColor: hex }}
      aria-label={label}
      aria-pressed={selected}
    />
  );
}

function StylePill({
  label, selected, onClick,
}: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "px-2.5 py-1 text-xs rounded-full border font-medium transition-colors whitespace-nowrap",
        selected
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-background hover:bg-muted text-muted-foreground border-border"
      )}
      aria-pressed={selected}
    >
      {label}
    </button>
  );
}

function RowLabel({ children }: { children: React.ReactNode }) {
  return <span className="text-xs font-medium text-muted-foreground w-20 shrink-0 pt-1">{children}</span>;
}

// ─── Main component ────────────────────────────────────────────────────────

interface AvatarBuilderProps {
  value: string;
  onChange: (url: string) => void;
}

export function AvatarBuilder({ value, onChange }: AvatarBuilderProps) {
  const [cfg, setCfg] = useState<AvatarConfig>(() => parseConfigFromValue(value) ?? DEFAULT_CONFIG);

  const update = useCallback((partial: Partial<AvatarConfig>) => {
    setCfg(prev => {
      const next = { ...prev, ...partial };
      onChange(svgToDataUrl(buildAvatarSvg(next)));
      return next;
    });
  }, [onChange]);

  // Emit initial value on mount if field is currently empty or a non-builder URL
  useEffect(() => {
    if (!value || !value.startsWith("data:")) {
      onChange(svgToDataUrl(buildAvatarSvg(cfg)));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const previewSvg = buildAvatarSvg(cfg);

  return (
    <div className="space-y-3">
      {/* Preview */}
      <div className="flex justify-center">
        <div className="h-28 w-28 rounded-full overflow-hidden border-2 border-border bg-muted shadow-sm">
          <img
            src={svgToDataUrl(previewSvg)}
            alt="Avatar preview"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="space-y-2.5 text-sm">
        {/* Skin */}
        <div className="flex items-start gap-2">
          <RowLabel>Skin</RowLabel>
          <div className="flex flex-wrap gap-2 pt-0.5">
            {SKIN_OPTIONS.map(o => (
              <ColorSwatch key={o.key} hex={o.hex} label={o.label} selected={cfg.skin === o.key} onClick={() => update({ skin: o.key })} />
            ))}
          </div>
        </div>

        {/* Eyes */}
        <div className="flex items-start gap-2">
          <RowLabel>Eyes</RowLabel>
          <div className="flex flex-wrap gap-2 pt-0.5">
            {EYE_OPTIONS.map(o => (
              <ColorSwatch key={o.key} hex={o.hex} label={o.label} selected={cfg.eyeColor === o.key} onClick={() => update({ eyeColor: o.key })} />
            ))}
          </div>
        </div>

        {/* Hair style */}
        <div className="flex items-start gap-2">
          <RowLabel>Hair</RowLabel>
          <div className="flex flex-wrap gap-1.5">
            {HAIR_STYLE_OPTIONS.map(o => (
              <StylePill key={o.key} label={o.label} selected={cfg.hairStyle === o.key} onClick={() => update({ hairStyle: o.key })} />
            ))}
          </div>
        </div>

        {/* Hair colour */}
        <div className="flex items-start gap-2">
          <RowLabel>Hair Colour</RowLabel>
          <div className="flex flex-wrap gap-2 pt-0.5">
            {HAIR_COLOR_OPTIONS.map(o => (
              <ColorSwatch key={o.key} hex={o.hex} label={o.label} selected={cfg.hairColor === o.key} onClick={() => update({ hairColor: o.key })} />
            ))}
          </div>
        </div>

        {/* Clothing */}
        <div className="flex items-start gap-2">
          <RowLabel>Outfit</RowLabel>
          <div className="flex flex-wrap gap-1.5">
            {CLOTHING_OPTIONS.map(o => (
              <StylePill key={o.key} label={o.label} selected={cfg.clothing === o.key} onClick={() => update({ clothing: o.key })} />
            ))}
          </div>
        </div>

        {/* Glasses */}
        <div className="flex items-center gap-2">
          <RowLabel>Glasses</RowLabel>
          <div className="flex items-center gap-2">
            <Switch
              id="glasses-toggle"
              checked={cfg.glasses}
              onCheckedChange={v => update({ glasses: v })}
            />
            <Label htmlFor="glasses-toggle" className="text-xs text-muted-foreground cursor-pointer">
              {cfg.glasses ? "On" : "Off"}
            </Label>
          </div>
        </div>
      </div>
    </div>
  );
}
