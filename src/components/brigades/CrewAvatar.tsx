import { User as UserIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { getImageUrl } from "@/utils";

// Background colors for initials; picked by a hash of the person's id so the
// same person always gets the same color and neighbours usually differ.
const COLORS = [
  "bg-sky-600",
  "bg-emerald-600",
  "bg-amber-600",
  "bg-rose-600",
  "bg-violet-600",
  "bg-teal-600",
  "bg-orange-600",
  "bg-indigo-600",
];

function colorFor(key: string) {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0;
  return COLORS[Math.abs(hash) % COLORS.length];
}

/** Up to two letters: first letters of the first two words ("Aram Petrosyan" → "AP"). */
function initialsOf(name?: string | null) {
  const words = (name || "").trim().split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((w) => Array.from(w)[0]?.toUpperCase() ?? "")
    .join("");
}

interface Props {
  person: { id: string; name?: string | null; avatarUrl?: string | null };
  /** Size, border and ring classes for the circle. */
  className?: string;
  /** Font size for the initials, e.g. "text-3xl" on a large avatar. */
  textClassName?: string;
}

/**
 * A crew member's photo, or their initials on a colored circle when they have
 * no photo or it fails to load (Radix shows the fallback in both cases).
 */
export function CrewAvatar({ person, className, textClassName = "text-sm" }: Props) {
  const src = person.avatarUrl ? getImageUrl(person.avatarUrl) : undefined;
  const initials = initialsOf(person.name);

  return (
    <Avatar className={cn("size-10", className)} title={person.name || ""}>
      {src && <AvatarImage src={src} alt={person.name || ""} className="object-cover" />}
      <AvatarFallback className={cn("font-semibold text-white", colorFor(person.id), textClassName)}>
        {initials || <UserIcon className="w-1/2 h-1/2" />}
      </AvatarFallback>
    </Avatar>
  );
}
