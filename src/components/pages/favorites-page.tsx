import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BadgeCheck, Heart, Loader2, MapPin, Star, Wrench } from "lucide-react";
import { useGetFavoritesQuery, useGetSkillsQuery } from "@/store/api/authApi";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { armeniaRegions } from "@/lib/armenia-regions";
import { getImageUrl, getLocalizedName } from "@/utils";
import { cn } from "@/lib/utils";
import { SEO } from "@/components/seo";
import type { FavoriteMaster, Skill, Technique } from "@/types";
import techniqueImg from "@/assets/technique.webp";

const DEFAULT_AVATAR = "/profile.png";

type Tab = "masters" | "techniques";

export default function FavoritesPageContent() {
  const { t, i18n } = useTranslation();
  const [tab, setTab] = useState<Tab>("masters");
  const { data, isLoading, isError } = useGetFavoritesQuery();
  const { data: skillsData } = useGetSkillsQuery(undefined);

  const masters = data?.masters ?? [];
  const techniques = data?.techniques ?? [];

  const getLocation = (regionId?: string | null, cityId?: string | null) => {
    const region = armeniaRegions.find((r) => r.id === regionId);
    if (!region) return "";
    const city = cityId ? region.cities.find((c) => c.id === cityId) : undefined;
    const regionName = getLocalizedName(region, i18n.language);
    return city ? `${getLocalizedName(city, i18n.language)}, ${regionName}` : regionName;
  };

  const getSkillName = (key: string) => {
    const skill = (skillsData as Skill[] | undefined)?.find((s) => s.key === key);
    return skill ? getLocalizedName(skill, i18n.language) : key;
  };

  const formatPrice = (technique: Technique) =>
    `${technique.price.toLocaleString()} ֏${technique.priceType === "HOURLY" ? ` / ${t("technique_price_per_hour", "hr")}` : ""}`;

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "masters", label: t("nav_masters", "Masters"), count: masters.length },
    { key: "techniques", label: t("techniques_page_title", "Techniques"), count: techniques.length },
  ];

  const renderMaster = (master: FavoriteMaster) => {
    const location = getLocation(master.userInfo?.regionId, master.userInfo?.cityId);
    const skills = master.userInfo?.skills ?? [];
    return (
      <Link
        key={master.id}
        to={`/masters/${master.id}`}
        className="relative bg-white dark:bg-zinc-900 rounded-xl shadow-sm border border-slate-100 dark:border-zinc-800 p-5 flex gap-4 hover:shadow-md transition-all group"
      >
        <FavoriteButton kind="master" id={master.id} className="absolute top-3 end-3" />
        <img
          src={master.avatarUrl ? getImageUrl(master.avatarUrl) || DEFAULT_AVATAR : DEFAULT_AVATAR}
          alt={master.name || ""}
          className="w-16 h-16 rounded-full object-cover shrink-0 bg-slate-100 dark:bg-zinc-800"
          loading="lazy"
          onError={(e) => { e.currentTarget.src = DEFAULT_AVATAR; }}
        />
        <div className="min-w-0 flex-1 pe-10 space-y-1.5">
          <h2 className="font-bold text-slate-900 dark:text-foreground group-hover:text-brand transition-colors flex items-center gap-1.5">
            <span className="truncate">{master.name || t("search_unnamed_master", "Unnamed Master")}</span>
            {master.verifiedAt && <BadgeCheck className="w-4 h-4 text-brand shrink-0" />}
          </h2>
          <div className="flex items-center gap-1 text-sm">
            <Star className={cn("w-4 h-4", master.reviewsCount ? "fill-orange-400 text-orange-400" : "text-slate-300 dark:text-zinc-600")} />
            <span className="font-semibold text-slate-700 dark:text-gray-300">
              {master.reviewsCount ? master.rating.toFixed(1) : "-"}
            </span>
            <span className="text-slate-500 dark:text-gray-400">({master.reviewsCount})</span>
          </div>
          {location && (
            <div className="flex items-center gap-1 text-sm text-slate-500 dark:text-gray-400">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{location}</span>
            </div>
          )}
          {skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {skills.slice(0, 3).map((s) => (
                <span key={s} className="bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-gray-300 text-xs px-2 py-0.5 rounded-md">
                  {getSkillName(s)}
                </span>
              ))}
              {skills.length > 3 && (
                <span className="text-xs text-slate-500 dark:text-gray-400 px-1 py-0.5">+{skills.length - 3}</span>
              )}
            </div>
          )}
        </div>
      </Link>
    );
  };

  const renderTechnique = (technique: Technique) => (
    <Link
      key={technique.id}
      to={`/technique/${technique.id}`}
      className="bg-white dark:bg-zinc-900 rounded-xl shadow-sm border border-slate-100 dark:border-zinc-800 overflow-hidden flex flex-col hover:shadow-md transition-all group"
    >
      <div className="relative aspect-video bg-slate-100 dark:bg-zinc-800 overflow-hidden">
        <FavoriteButton kind="technique" id={technique.id} className="absolute top-3 end-3 z-10" />
        <img
          src={technique.imageUrls?.[0] ? getImageUrl(technique.imageUrls[0]) || techniqueImg : techniqueImg}
          alt={technique.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
          onError={(e) => { e.currentTarget.src = techniqueImg; }}
        />
      </div>
      <div className="p-5 flex flex-col flex-1 gap-2">
        <h2 className="text-lg font-bold text-slate-900 dark:text-foreground line-clamp-1 group-hover:text-brand transition-colors">
          {technique.name}
        </h2>
        <div className="flex items-center gap-1 text-sm">
          <Star className={cn("w-4 h-4", technique.reviewsCount ? "fill-orange-400 text-orange-400" : "text-slate-300 dark:text-zinc-600")} />
          <span className="font-semibold text-slate-700 dark:text-gray-300">
            {technique.reviewsCount ? (technique.rating ?? 0).toFixed(1) : "-"}
          </span>
          <span className="text-slate-500 dark:text-gray-400">({technique.reviewsCount ?? 0})</span>
        </div>
        <div className="flex items-center justify-between pt-3 mt-auto border-t border-slate-100 dark:border-zinc-800">
          <span className="text-brand font-bold">{formatPrice(technique)}</span>
          {technique.owner?.name && (
            <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-gray-400 truncate max-w-[140px]">
              <Wrench className="w-3.5 h-3.5 shrink-0" />
              {technique.owner.name}
            </span>
          )}
        </div>
      </div>
    </Link>
  );

  const items = tab === "masters" ? masters : techniques;

  return (
    <div className="flex-1 w-full bg-slate-50 dark:bg-background min-h-[calc(100vh-140px)] py-8 px-4 sm:px-6 lg:px-8">
      <SEO title={t("nav_favorites", "Favorites")} />
      <div className="max-w-6xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-brand">{t("nav_favorites", "Favorites")}</h1>

        <div role="tablist" className="inline-flex rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-1">
          {tabs.map(({ key, label, count }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={cn(
                "px-4 h-9 rounded-md text-sm font-medium transition-colors",
                tab === key
                  ? "bg-brand text-white"
                  : "text-slate-600 dark:text-gray-300 hover:text-brand",
              )}
            >
              {label} <span className="opacity-70">({count})</span>
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-brand" />
          </div>
        ) : isError ? (
          <p className="text-red-500 text-center py-16">{t("favorites_load_error", "Failed to load favorites.")}</p>
        ) : items.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 p-12 rounded-2xl shadow-sm border border-slate-100 dark:border-zinc-800 text-center">
            <Heart className="w-10 h-10 text-brand mx-auto mb-4" />
            <h2 className="text-xl font-bold text-slate-800 dark:text-foreground mb-2">
              {tab === "masters"
                ? t("favorites_empty_masters", "No saved masters yet")
                : t("favorites_empty_techniques", "No saved techniques yet")}
            </h2>
            <p className="text-slate-500 dark:text-gray-400 mb-6">
              {t("favorites_empty_desc", "Tap the heart on a card to save it here.")}
            </p>
            <Link
              to={tab === "masters" ? "/search" : "/technique"}
              className="inline-flex items-center h-10 px-5 rounded-md bg-brand text-white font-medium hover:bg-brand/90 transition-colors"
            >
              {tab === "masters"
                ? t("favorites_browse_masters", "Browse masters")
                : t("favorites_browse_techniques", "Browse techniques")}
            </Link>
          </div>
        ) : tab === "masters" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{masters.map(renderMaster)}</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">{techniques.map(renderTechnique)}</div>
        )}
      </div>
    </div>
  );
}
