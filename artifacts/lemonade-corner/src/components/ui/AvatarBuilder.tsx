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
  return `
    <rect x="62" y="90" width="24" height="16" rx="8" fill="rgba(0,0,0,0.07)" stroke="#333" stroke-width="1.8"/>
    <rect x="114" y="90" width="24" height="16" rx="8" fill="rgba(0,0,0,0.07)" stroke="#333" stroke-width="1.8"/>
    <line x1="86" y1="98" x2="114" y2="98" stroke="#333" stroke-width="1.8"/>
    <line x1="48" y1="97" x2="62" y2="97" stroke="#333" stroke-width="1.5"/>
    <line x1="138" y1="97" x2="152" y2="97" stroke="#333" stroke-width="1.5"/>`;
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
  switch (style) {
    case "long":
      return `
        <path d="M48,104 L40,162 Q48,178 62,172 L64,118" fill="${hairHex}"/>
        <path d="M152,104 L160,162 Q152,178 138,172 L136,118" fill="${hairHex}"/>`;
    case "straight":
      return `
        <path d="M48,104 L38,168 Q46,182 62,176 L64,118" fill="${hairHex}"/>
        <path d="M152,104 L162,168 Q154,182 138,176 L136,118" fill="${hairHex}"/>`;
    case "wavy":
      return `
        <path d="M48,104 L44,134 Q38,152 46,166 Q42,176 52,178 Q58,180 62,174 L60,118" fill="${hairHex}"/>
        <path d="M152,104 L156,134 Q162,152 154,166 Q158,176 148,178 Q142,180 138,174 L140,118" fill="${hairHex}"/>`;
    case "hijab":
      return `<ellipse cx="100" cy="108" rx="66" ry="72" fill="${hairHex}"/>`;
    default:
      return "";
  }
}

function buildHairFrontSvg(style: HairStyle, hairHex: string): string {
  const hd = darken(hairHex, 12);
  switch (style) {
    case "short":
      return `<path d="M48,104 A52,52 0 0,1 152,104 L150,82 Q128,46 100,46 Q72,46 50,82 Z" fill="${hairHex}"/>`;
    case "fade":
      return `
        <path d="M54,104 A46,46 0 0,1 146,104 L144,84 Q124,50 100,50 Q76,50 56,84 Z" fill="${hairHex}"/>
        <path d="M48,104 Q48,94 54,84 L56,84 L54,104 Z" fill="${hairHex}" opacity="0.45"/>
        <path d="M152,104 Q152,94 146,84 L144,84 L146,104 Z" fill="${hairHex}" opacity="0.45"/>`;
    case "long":
      return `<path d="M48,104 A52,52 0 0,1 152,104 L150,82 Q128,46 100,46 Q72,46 50,82 Z" fill="${hairHex}"/>`;
    case "straight":
      return `<path d="M48,104 A52,52 0 0,1 152,104 L150,82 Q128,46 100,46 Q72,46 50,82 Z" fill="${hairHex}"/>`;
    case "wavy":
      return `
        <path d="M48,104 A52,52 0 0,1 152,104 L150,82 Q128,46 100,46 Q72,46 50,82 Z" fill="${hairHex}"/>
        <path d="M48,104 Q52,114 48,122" stroke="${hairHex}" stroke-width="9" fill="none" stroke-linecap="round"/>
        <path d="M152,104 Q148,114 152,122" stroke="${hairHex}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    case "curly":
      return `
        <circle cx="100" cy="68"  r="17" fill="${hairHex}"/>
        <circle cx="80"  cy="73"  r="14" fill="${hairHex}"/>
        <circle cx="120" cy="73"  r="14" fill="${hairHex}"/>
        <circle cx="64"  cy="90"  r="13" fill="${hairHex}"/>
        <circle cx="136" cy="90"  r="13" fill="${hairHex}"/>
        <circle cx="90"  cy="60"  r="12" fill="${hairHex}"/>
        <circle cx="110" cy="60"  r="12" fill="${hairHex}"/>
        <circle cx="74"  cy="62"  r="10" fill="${hd}"/>
        <circle cx="126" cy="62"  r="10" fill="${hd}"/>
        <circle cx="100" cy="54"  r="10" fill="${hd}"/>`;
    case "frizzy":
      return `
        <circle cx="100" cy="72"  r="28" fill="${hairHex}"/>
        <circle cx="78"  cy="76"  r="20" fill="${hairHex}"/>
        <circle cx="122" cy="76"  r="20" fill="${hairHex}"/>
        <circle cx="60"  cy="96"  r="15" fill="${hairHex}"/>
        <circle cx="140" cy="96"  r="15" fill="${hairHex}"/>
        <circle cx="86"  cy="56"  r="16" fill="${hairHex}"/>
        <circle cx="114" cy="56"  r="16" fill="${hairHex}"/>
        <circle cx="68"  cy="68"  r="14" fill="${hd}"/>
        <circle cx="132" cy="68"  r="14" fill="${hd}"/>
        <circle cx="100" cy="50"  r="14" fill="${hd}"/>
        <circle cx="74"  cy="54"  r="11" fill="${hd}"/>
        <circle cx="126" cy="54"  r="11" fill="${hd}"/>`;
    case "hijab":
      // Ring over head exposing face oval using evenodd
      return `<path d="
          M48,100 A52,52 0 1,1 152,100 A52,52 0 1,1 48,100 Z
          M67,104 A34,44 0 1,0 133,104 A34,44 0 1,0 67,104 Z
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
  return <span className="text-xs font-medium text-muted-foreground w-16 shrink-0 pt-1">{children}</span>;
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

        {/* Hair colour (hidden for hijab since hijab colour = hair colour, shown as "Hijab") */}
        <div className="flex items-start gap-2">
          <RowLabel>{cfg.hairStyle === "hijab" ? "Hijab" : "Colour"}</RowLabel>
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
