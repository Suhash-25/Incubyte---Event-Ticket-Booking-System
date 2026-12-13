import { useState } from "react";
import { Sparkles } from "lucide-react";

interface EventImageProps {
  src?: string | null;
  alt: string;
  category?: string;
  className?: string;
}

const CATEGORY_GRADIENTS: Record<string, string> = {
  "music festivals": "from-violet-900 via-fuchsia-900/80 to-slate-900",
  "technology conferences": "from-blue-900 via-indigo-900/80 to-slate-900",
  "stand-up comedy": "from-amber-900/80 via-rose-900/70 to-slate-900",
  "cultural festivals": "from-purple-900 via-pink-900/70 to-slate-900",
  "food festivals": "from-orange-900/80 via-amber-900/70 to-slate-900",
  "startup and entrepreneurship events": "from-cyan-900 via-blue-900/80 to-slate-900",
  workshops: "from-emerald-900/80 via-teal-900/70 to-slate-900",
  "art and theatre": "from-rose-900/80 via-purple-900/80 to-slate-900",
};

export function EventImage({ src, alt, category, className = "h-48 w-full" }: EventImageProps) {
  const [failed, setFailed] = useState(false);
  const gradient =
    CATEGORY_GRADIENTS[(category || "").toLowerCase()] ||
    "from-indigo-950 via-violet-950 to-slate-900";

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br ${gradient} text-slate-300 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="h-8 w-8 text-violet-300/80" />
        {category && (
          <span className="mt-2 text-xs font-medium uppercase tracking-widest text-slate-300/80">
            {category}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
