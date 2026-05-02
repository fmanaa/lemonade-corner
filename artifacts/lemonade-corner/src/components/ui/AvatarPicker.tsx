import { useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Check, Link } from "lucide-react";

const PRESETS = [
  { url: "https://api.dicebear.com/9.x/adventurer/svg?seed=Felix&backgroundColor=b6e3f4",   label: "Felix",  cat: "Animals" },
  { url: "https://api.dicebear.com/9.x/adventurer/svg?seed=Lily&backgroundColor=ffd5dc",    label: "Lily",   cat: "Animals" },
  { url: "https://api.dicebear.com/9.x/adventurer/svg?seed=Milo&backgroundColor=d1f7c4",    label: "Milo",   cat: "Animals" },
  { url: "https://api.dicebear.com/9.x/adventurer/svg?seed=Zoe&backgroundColor=ffeaa7",     label: "Zoe",    cat: "Animals" },
  { url: "https://api.dicebear.com/9.x/adventurer/svg?seed=Luna&backgroundColor=c0aede",    label: "Luna",   cat: "Animals" },
  { url: "https://api.dicebear.com/9.x/adventurer/svg?seed=Buddy&backgroundColor=b6e3f4",   label: "Buddy",  cat: "Animals" },
  { url: "https://api.dicebear.com/9.x/bottts/svg?seed=Sparky&backgroundColor=d1d4f9",      label: "Sparky", cat: "Robots"  },
  { url: "https://api.dicebear.com/9.x/bottts/svg?seed=Bolt&backgroundColor=c7f2a4",        label: "Bolt",   cat: "Robots"  },
  { url: "https://api.dicebear.com/9.x/bottts/svg?seed=Chip&backgroundColor=ffd5dc",        label: "Chip",   cat: "Robots"  },
  { url: "https://api.dicebear.com/9.x/bottts/svg?seed=Gizmo&backgroundColor=ffe9a7",       label: "Gizmo",  cat: "Robots"  },
  { url: "https://api.dicebear.com/9.x/bottts/svg?seed=Byte&backgroundColor=b6e3f4",        label: "Byte",   cat: "Robots"  },
  { url: "https://api.dicebear.com/9.x/bottts/svg?seed=Nova&backgroundColor=f4e4c1",        label: "Nova",   cat: "Robots"  },
  { url: "https://api.dicebear.com/9.x/pixel-art/svg?seed=Hero&backgroundColor=b6e3f4",     label: "Hero",   cat: "Pixel"   },
  { url: "https://api.dicebear.com/9.x/pixel-art/svg?seed=Star&backgroundColor=ffd5dc",     label: "Star",   cat: "Pixel"   },
  { url: "https://api.dicebear.com/9.x/pixel-art/svg?seed=Ace&backgroundColor=d1f7c4",      label: "Ace",    cat: "Pixel"   },
  { url: "https://api.dicebear.com/9.x/pixel-art/svg?seed=Blaze&backgroundColor=ffeaa7",    label: "Blaze",  cat: "Pixel"   },
  { url: "https://api.dicebear.com/9.x/fun-emoji/svg?seed=Happy&backgroundColor=ffeaa7",    label: "Happy",  cat: "Emoji"   },
  { url: "https://api.dicebear.com/9.x/fun-emoji/svg?seed=Cool&backgroundColor=b6e3f4",     label: "Cool",   cat: "Emoji"   },
  { url: "https://api.dicebear.com/9.x/fun-emoji/svg?seed=Sunny&backgroundColor=d1f7c4",    label: "Sunny",  cat: "Emoji"   },
  { url: "https://api.dicebear.com/9.x/fun-emoji/svg?seed=Spark&backgroundColor=c0aede",    label: "Spark",  cat: "Emoji"   },
] as const;

const CATS = ["All", "Animals", "Robots", "Pixel", "Emoji"] as const;

interface AvatarPickerProps {
  value: string;
  onChange: (url: string) => void;
}

export function AvatarPicker({ value, onChange }: AvatarPickerProps) {
  const [tab, setTab] = useState<"pick" | "url">("pick");
  const [activeCat, setActiveCat] = useState<string>("All");
  const [customUrl, setCustomUrl] = useState(
    PRESETS.some(p => p.url === value) ? "" : value
  );

  const isPreset = PRESETS.some(p => p.url === value);
  const visible = activeCat === "All" ? PRESETS : PRESETS.filter(p => p.cat === activeCat);

  const handlePresetClick = (url: string) => {
    onChange(url);
    setCustomUrl("");
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomUrl(e.target.value);
    onChange(e.target.value);
  };

  return (
    <div className="space-y-3">
      {/* Preview */}
      <div className="flex items-center gap-3">
        <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center overflow-hidden border-2 border-border shrink-0">
          {value ? (
            <img src={value} alt="Avatar preview" className="w-full h-full object-cover" />
          ) : (
            <span className="text-muted-foreground text-xl">?</span>
          )}
        </div>
        <div className="text-sm text-muted-foreground">
          {value ? (isPreset ? "Character selected" : "Custom image") : "No avatar selected"}
        </div>
      </div>

      {/* Tab switcher */}
      <div className="flex rounded-lg border border-border overflow-hidden text-sm">
        <button
          type="button"
          onClick={() => setTab("pick")}
          className={cn(
            "flex-1 py-1.5 px-3 font-medium transition-colors",
            tab === "pick" ? "bg-primary text-primary-foreground" : "bg-background hover:bg-muted text-muted-foreground"
          )}
        >
          Pick a Character
        </button>
        <button
          type="button"
          onClick={() => setTab("url")}
          className={cn(
            "flex-1 py-1.5 px-3 font-medium transition-colors flex items-center justify-center gap-1.5",
            tab === "url" ? "bg-primary text-primary-foreground" : "bg-background hover:bg-muted text-muted-foreground"
          )}
        >
          <Link className="h-3.5 w-3.5" />
          Custom URL
        </button>
      </div>

      {tab === "pick" ? (
        <div className="space-y-2">
          {/* Category filter */}
          <div className="flex gap-1 flex-wrap">
            {CATS.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={cn(
                  "px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors border",
                  activeCat === cat
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background hover:bg-muted text-muted-foreground border-border"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Avatar grid */}
          <div className="grid grid-cols-5 gap-2 max-h-52 overflow-y-auto pr-1">
            {visible.map(preset => {
              const selected = value === preset.url;
              return (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => handlePresetClick(preset.url)}
                  title={preset.label}
                  className={cn(
                    "relative flex flex-col items-center gap-1 p-1 rounded-lg transition-all group",
                    selected
                      ? "ring-2 ring-primary ring-offset-1"
                      : "hover:bg-muted"
                  )}
                >
                  <div className="h-12 w-12 rounded-full overflow-hidden bg-muted border border-border">
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground leading-none truncate w-full text-center">
                    {preset.label}
                  </span>
                  {selected && (
                    <span className="absolute top-0.5 right-0.5 h-4 w-4 bg-primary rounded-full flex items-center justify-center">
                      <Check className="h-2.5 w-2.5 text-primary-foreground" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <Input
            placeholder="https://example.com/avatar.png"
            value={customUrl}
            onChange={handleCustomChange}
          />
          <p className="text-xs text-muted-foreground">Paste any image URL to use as a custom avatar.</p>
        </div>
      )}
    </div>
  );
}
