import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useAppSelector } from "@/store/hooks";
import { useRequireLogin } from "@/components/auth/login-required-context";
import { useGetFavoriteIdsQuery, useToggleFavoriteMutation } from "@/store/api/authApi";
import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
  kind: "master" | "technique";
  id: string;
  /** "icon": round heart that sits on a card. "button": heart with a text label. */
  variant?: "icon" | "button";
  className?: string;
}

// Heart toggle for saving a master or technique. Logged out, it asks the
// visitor to log in. Safe inside clickable cards: it never triggers the card.
export function FavoriteButton({ kind, id, variant = "icon", className }: FavoriteButtonProps) {
  const { t } = useTranslation();
  const isLoggedIn = useAppSelector((s) => !!s.auth.token);
  const requireLogin = useRequireLogin();
  const { data } = useGetFavoriteIdsQuery(undefined, { skip: !isLoggedIn });
  const [toggleFavorite] = useToggleFavoriteMutation();

  const ids = kind === "master" ? data?.masterIds : data?.techniqueIds;
  const isSaved = !!ids?.includes(id);
  const label = isSaved
    ? t("favorite_remove", "Remove from favorites")
    : t("favorite_add", "Add to favorites");

  const handleClick = async (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoggedIn) {
      requireLogin();
      return;
    }
    try {
      await toggleFavorite({ kind, id, saved: !isSaved }).unwrap();
    } catch {
      toast.error(t("favorite_error", "Could not update favorites. Please try again."));
    }
  };

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={isSaved}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-md border px-4 h-10 text-sm font-medium transition-colors",
          isSaved
            ? "border-red-200 bg-red-50 text-red-600 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400"
            : "border-input bg-background hover:bg-accent hover:text-accent-foreground",
          className,
        )}
      >
        <Heart className={cn("w-4 h-4", isSaved && "fill-current")} />
        {isSaved ? t("favorite_saved", "Saved") : t("favorite_save", "Save")}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={isSaved}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex items-center justify-center w-9 h-9 rounded-full shadow-sm bg-white/90 dark:bg-zinc-900/90 backdrop-blur-sm transition-colors hover:bg-white dark:hover:bg-zinc-800",
        isSaved ? "text-red-500" : "text-slate-500 hover:text-red-500 dark:text-gray-400",
        className,
      )}
    >
      <Heart className={cn("w-5 h-5", isSaved && "fill-current")} />
    </button>
  );
}
