import { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

// ─── Types ─────────────────────────────────────────────────────────────────

export type SkinTone = "black" | "brown" | "tan" | "hazel" | "yellow" | "beige" | "white";
export type EyeColor = "brown" | "hazel" | "blue" | "green" | "black";
export type HairStyle = "hijab" | "curly" | "long" | "short" | "fade" | "frizzy" | "wavy" | "straight";
export type HairColor = "black" | "brown" | "blonde" | "orange" | "red" | "blue";
export type ClothingType = "suit" | "hoodie" | "t-shirt" | "dress" | "abaya";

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
  { key: "fade",     label: "Fade"     },
  { key: "curly",    label: "Curly"    },
  { key: "wavy",     label: "Wavy"     },
  { key: "long",     label: "Long"     },
  { key: "straight", label: "Straight" },
  { key: "frizzy",   label: "Frizzy"   },
  { key: "hijab",    label: "Hijab"    },
];

const HAIR_COLOR_OPTIONS: { key: HairColor; hex: string; label: string }[] = [
  { key: "black",  hex: "#1A1A1A", label: "Black"  },
  { key: "brown",  hex: "#6B3A2A", label: "Brown"  },
  { key: "blonde", hex: "#E8C547", label: "Blonde" },
  { key: "orange", hex: "#E8753A", label: "Orange" },
  { key: "red",    hex: "#C0392B", label: "Red"    },
  { key: "blue",   hex: "#4A90D9", label: "Blue"   },
];

const CLOTHING_OPTIONS: { key: ClothingType; label: string }[] = [
  { key: "t-shirt", label: "T-Shirt" },
  { key: "hoodie",  label: "Hoodie"  },
  { key: "suit",    label: "Suit"    },
  { key: "dress",   label: "Dress"   },
  { key: "abaya",   label: "Abaya"   },
];

const CLOTHING_COLOR_MAP: Record<ClothingType, string> = {
  "t-shirt": "#3498DB",
  hoodie:    "#E74C3C",
  suit:      "#2C3E50",
  dress:     "#9B59B6",
  abaya:     "#1A1A2E",
};

const BROW_COLOR_MAP: Record<HairColor, string> = {
  black:  "#1A1A1A",
  brown:  "#4A2810",
  blonde: "#8B6914",
  orange: "#8B3A00",
  red:    "#7B1A14",
  blue:   "#1A3A8B",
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
        <circle cx="93" cy="157" r="2.5" fill="rgba(255,255,255,0.45)"/>
        <circle cx="107" cy="157" r="2.5" fill="rgba(255,255,255,0.45)"/>
        <line x1="93" y1="157" x2="87" y2="170" stroke="rgba(255,255,255,0.45)" stroke-width="1.5"/>
        <line x1="107" y1="157" x2="113" y2="170" stroke="rgba(255,255,255,0.45)" stroke-width="1.5"/>`;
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
    case "abaya":
      return `
        <path d="M44,220 L44,164 Q50,152 70,150 Q100,146 130,150 Q150,152 156,164 L156,220 Z" fill="${c}"/>
        <path d="M44,164 Q28,160 20,174 L20,220 L44,220 Z" fill="${c}"/>
        <path d="M156,164 Q172,160 180,174 L180,220 L156,220 Z" fill="${c}"/>
        <path d="M70,150 Q100,146 130,150" stroke="rgba(255,255,255,0.12)" stroke-width="1.5" fill="none"/>`;
    default:
      return "";
  }
}

function buildHairBackSvg(style: HairStyle, hairHex: string): string {
  // Only the hijab needs a backing shape drawn BEFORE the head circle.
  // Long/straight/wavy side panels are rendered inside buildHairFrontSvg (drawn after face features).
  if (style === "hijab") {
    return `<ellipse cx="100" cy="108" rx="66" ry="72" fill="${hairHex}"/>`;
  }
  return "";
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

    // ── Fade: very high temple line y≈96, forehead y≈72 ──
    case "fade":
      return cap("Q142,96 124,84 Q100,72 76,84 Q58,96 48,100");

    // ── Long: same front cap + flowing side panels ──
    case "long": {
      const panels = `
        <path d="M46,100 Q36,126 36,156 Q38,175 52,179 L58,112 Q52,108 46,100 Z" fill="${hairHex}"/>
        <path d="M154,100 Q164,126 164,156 Q162,175 148,179 L142,112 Q148,108 154,100 Z" fill="${hairHex}"/>`;
      return panels + cap("Q138,92 118,78 Q100,66 82,78 Q62,92 48,100");
    }

    // ── Straight: same front cap + straight-edged panels ──
    case "straight": {
      const panels = `
        <path d="M46,100 L36,165 Q40,181 54,179 L60,110 Q54,106 46,100 Z" fill="${hairHex}"/>
        <path d="M154,100 L164,165 Q160,181 146,179 L140,110 Q146,106 154,100 Z" fill="${hairHex}"/>`;
      return panels + cap("Q138,92 118,78 Q100,66 82,78 Q62,92 48,100");
    }

    // ── Wavy: same front cap + wavy-curved panels ──
    case "wavy": {
      const panels = `
        <path d="M46,100 Q34,122 40,146 Q32,164 44,175 Q50,181 58,175 L60,110 Q54,106 46,100 Z" fill="${hairHex}"/>
        <path d="M154,100 Q166,122 160,146 Q168,164 156,175 Q150,181 142,175 L140,110 Q146,106 154,100 Z" fill="${hairHex}"/>`;
      return panels + cap("Q138,92 118,78 Q100,66 82,78 Q62,92 48,100");
    }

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

    // ── Frizzy: large circles centered OUTSIDE the head boundary (afro silhouette) ──
    case "frizzy":
      return `
        <circle cx="38"  cy="100" r="15" fill="${hairHex}"/>
        <circle cx="42"  cy="78"  r="16" fill="${hairHex}"/>
        <circle cx="52"  cy="57"  r="17" fill="${hairHex}"/>
        <circle cx="68"  cy="42"  r="18" fill="${hairHex}"/>
        <circle cx="100" cy="34"  r="20" fill="${hairHex}"/>
        <circle cx="132" cy="42"  r="18" fill="${hairHex}"/>
        <circle cx="148" cy="57"  r="17" fill="${hairHex}"/>
        <circle cx="158" cy="78"  r="16" fill="${hairHex}"/>
        <circle cx="162" cy="100" r="15" fill="${hairHex}"/>
        <circle cx="80"  cy="36"  r="16" fill="${hd}"/>
        <circle cx="120" cy="36"  r="16" fill="${hd}"/>
        <circle cx="57"  cy="66"  r="14" fill="${hd}"/>
        <circle cx="143" cy="66"  r="14" fill="${hd}"/>`;

    // ── Hijab: evenodd ring — outer = head circle, inner = face oval ──
    // Full outer circle: two CCW (sweep=0) semicircle arcs
    // Inner oval cx=100, cy=104, rx=34, ry=44 → side points (66,104) and (134,104)
    case "hijab":
      return `<path d="
          M48,100 A52,52 0 0,0 152,100 A52,52 0 0,0 48,100 Z
          M66,104 A34,44 0 0,1 134,104 A34,44 0 0,1 66,104 Z
        " fill="${hairHex}" fill-rule="evenodd"/>`;

    default:
      return "";
  }
}

function buildAvatarSvg(cfg: AvatarConfig): string {
  const skinHex = SKIN_OPTIONS.find(s => s.key === cfg.skin)!.hex;
  const eyeHex  = EYE_OPTIONS.find(e => e.key === cfg.eyeColor)!.hex;
  const hairHex = HAIR_COLOR_OPTIONS.find(h => h.key === cfg.hairColor)!.hex;
  const skinDk  = darken(skinHex, 18);
  const browHex = cfg.hairStyle === "hijab" ? "#3A2010" : BROW_COLOR_MAP[cfg.hairColor];

  const configComment = `<!-- avatar-config:${JSON.stringify(cfg)} -->`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220">
${configComment}
  ${buildClothingSvg(cfg.clothing)}
  ${buildHairBackSvg(cfg.hairStyle, hairHex)}
  <rect x="87" y="149" width="26" height="22" rx="3" fill="${skinHex}"/>
  <circle cx="100" cy="100" r="52" fill="${skinHex}"/>
  <circle cx="47"  cy="104" r="9" fill="${skinHex}"/>
  <circle cx="153" cy="104" r="9" fill="${skinHex}"/>
  <circle cx="47"  cy="104" r="5" fill="${skinDk}"/>
  <circle cx="153" cy="104" r="5" fill="${skinDk}"/>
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
