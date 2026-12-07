import { getImageUrl } from '@/utils';
import { SEO } from '@/components/seo'
import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Loader2, Star, Award, CheckCircle2, Clock, ChevronLeft, ChevronRight, MoreHorizontal, Search, User, Users, X } from "lucide-react";
import { useGlobalSearchQuery, useGetSkillsQuery, useSearchBrigadesQuery } from "@/store/api/authApi";
import { BrigadeSearchCard } from "@/components/brigades/BrigadeSearchCard";
import { armeniaRegions } from "@/lib/armenia-regions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { MultiSelect } from "@/components/ui/multi-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useAppSelector } from "@/store/hooks";
import type { Master, Skill } from "@/types";
import { formatAllLocations, getLocalizedName, isTopRated } from "@/utils";
import { cn } from "@/lib/utils";
import { useCardLink } from "@/lib/use-card-link";
import { FavoriteButton } from "@/components/favorites/favorite-button";

export default function SearchPageContent() {
  const { t, i18n } = useTranslation();
  const cardLink = useCardLink();
  const { user } = useAppSelector((state) => state.auth);
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [debouncedSearch, setDebouncedSearch] = useState(searchInput);

  const [page, setPage] = useState(1);
  const [topRated, setTopRated] = useState(false);
  const [availableNow, setAvailableNow] = useState(false);
  const [regionId, setRegionId] = useState<string>("");
  const [cityId, setCityId] = useState<string>("");
  // What the results list shows; kept in the URL (?type=brigades) so it survives back/refresh.
  const mode: "masters" | "brigades" = searchParams.get("type") === "brigades" ? "brigades" : "masters";
  const [sortBy, setSortBy] = useState<"relevance" | "rating" | "members" | "jobs">("relevance");

  const switchMode = (next: "masters" | "brigades") => {
    if (next === mode) return;
    const newParams = new URLSearchParams(searchParams);
    if (next === "brigades") newParams.set("type", "brigades");
    else newParams.delete("type");
    setSearchParams(newParams, { replace: true });
    // Team size and jobs done only exist for brigades.
    if (next === "masters" && (sortBy === "members" || sortBy === "jobs")) setSortBy("relevance");
    setPage(1);
  };
  const [skills, setSkills] = useState<string[]>([]);
  const [minRating, setMinRating] = useState<number | undefined>();
  const [maxRating, setMaxRating] = useState<number | undefined>();
  const [priceUnit, setPriceUnit] = useState<"daily" | "sqm">("daily");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [debouncedPrice, setDebouncedPrice] = useState({ min: "", max: "" });

  const limit = 10;

  // Wait until the user stops typing a price before searching.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedPrice({ min: minPriceInput, max: maxPriceInput });
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [minPriceInput, maxPriceInput]);

  const toPrice = (v: string) => {
    const n = Number(v);
    return v.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  const minPrice = toPrice(debouncedPrice.min);
  const maxPrice = toPrice(debouncedPrice.max);

  const hasExtraFilters =
    topRated || availableNow || !!regionId || skills.length > 0 ||
    minRating !== undefined || maxRating !== undefined ||
    minPriceInput !== "" || maxPriceInput !== "";

  const clearFilters = () => {
    setTopRated(false);
    setAvailableNow(false);
    setRegionId("");
    setCityId("");
    setSkills([]);
    setMinRating(undefined);
    setMaxRating(undefined);
    setMinPriceInput("");
    setMaxPriceInput("");
    setPage(1);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1); // Reset to page 1 on new search

      const newParams = new URLSearchParams(searchParams);
      if (searchInput) {
        newParams.set("q", searchInput);
      } else {
        newParams.delete("q");
      }
      setSearchParams(newParams, { replace: true });
    }, 500);
    return () => clearTimeout(timer);
  }, [searchInput, searchParams, setSearchParams]);

  const sharedArgs = {
    page,
    limit,
    search: debouncedSearch,
    regionId: regionId || undefined,
    cityId: cityId || undefined,
    topRated: topRated || undefined,
    availableNow: availableNow || undefined,
    skills: skills.length ? skills : undefined,
    minRating,
    maxRating,
  };

  const mastersQuery = useGlobalSearchQuery(
    {
      ...sharedArgs,
      sortBy: sortBy === "rating" ? "rating" : "relevance",
      priceUnit,
      minPrice,
      maxPrice,
    },
    { skip: mode !== "masters" },
  );
  const brigadesQuery = useSearchBrigadesQuery({ ...sharedArgs, sortBy }, { skip: mode !== "brigades" });
  const { isLoading, isError } = mode === "brigades" ? brigadesQuery : mastersQuery;

  const { data: skillsData } = useGetSkillsQuery(undefined);

  const skillOptions = ((skillsData as Skill[] | undefined) ?? [])
    .map((s) => ({ value: s.key, label: getLocalizedName(s, i18n.language) }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const ratingSteps = [1, 2, 3, 4, 4.5, 5];

  const getLocalizedSkillName = (skillKey: string) => {
    if (!skillsData) return skillKey;
    const skill = skillsData.find((s: Skill) => s.key === skillKey);
    if (!skill) return skillKey;
    return getLocalizedName(skill, i18n.language);
  };

  const getLocalizedSkills = (skills?: string[] | null) => {
    if (!skills || skills.length === 0) return "";
    return skills.map(getLocalizedSkillName).join(" | ");
  };

  const masters: Master[] = mode === "masters" ? mastersQuery.data?.masters?.items ?? [] : [];
  const brigades = mode === "brigades" ? brigadesQuery.data?.items ?? [] : [];
  const totalPages: number =
    (mode === "brigades" ? brigadesQuery.data?.totalPages : mastersQuery.data?.masters?.totalPages) || 1;
  const resultCount = mode === "brigades" ? brigades.length : masters.length;

  const selectedRegion = armeniaRegions.find((r) => r.id === regionId);

  return (
    <div className="flex-1 w-full bg-white dark:bg-background dark:text-foreground min-h-[calc(100vh-140px)] py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <SEO title={t('search')} />
      <div className="max-w-6xl mx-auto">

        {/* Top Search Bar */}
        <div className="mb-8 flex justify-center">
          <div className="relative w-full max-w-2xl border border-gray-300 dark:border-border rounded-lg shadow-sm flex items-center px-4 h-14 bg-white dark:bg-card transition-shadow focus-within:ring-2 focus-within:ring-brand/20 focus-within:border-brand">
            <Search className="w-5 h-5 text-gray-400 me-3 shrink-0" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("search_skills_placeholder", "Search skills, example shinarar...")}
              className="flex-1 min-w-0 bg-transparent border-none focus:outline-none text-base text-gray-900 dark:text-foreground placeholder-gray-400"
            />
            {searchInput && (
              <button onClick={() => setSearchInput("")} className="text-gray-400 hover:text-gray-600 focus:outline-none p-1 shrink-0">
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">

          {/* Left Sidebar */}
          <div className="w-full lg:w-64 shrink-0 space-y-8">
            <div>
              <h3 className="font-semibold text-lg text-gray-900 dark:text-foreground mb-4 flex items-center">
                {t("search_talent_badge", "Talent badge")}
                <div className="ms-2 w-4 h-4 rounded-full border border-gray-300 dark:border-gray-600 flex items-center justify-center text-[10px] text-gray-500 dark:text-gray-400 font-bold cursor-help" title={t("search_talent_badge_tooltip", "These badges help you identify the best talent.")}>?</div>
              </h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <Checkbox
                    id="top-rated"
                    checked={topRated}
                    onCheckedChange={(c) => { setTopRated(c === true); setPage(1); }}
                  />
                  <Label htmlFor="top-rated" className="flex items-center cursor-pointer text-gray-700 dark:text-gray-300 font-medium">
                    <Star className="w-4 h-4 text-orange-500 fill-orange-500 me-2" />
                    {t("search_top_rated", "Top Rated")}
                  </Label>
                </div>
                <div className="flex items-center space-x-3">
                  <Checkbox
                    id="available-now"
                    checked={availableNow}
                    onCheckedChange={(c) => { setAvailableNow(c === true); setPage(1); }}
                  />
                  <Label htmlFor="available-now" className="flex items-center cursor-pointer text-gray-700 dark:text-gray-300 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-green-600 me-2" />
                    {t("search_available_now", "Available now")}
                  </Label>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-lg text-gray-900 dark:text-foreground mb-4">{t("search_location", "Location")}</h3>
              <div className="space-y-4">
                <div>
                  <Select
                    value={regionId}
                    onValueChange={(val) => {
                      setRegionId(val === "all" ? "" : val);
                      setCityId("");
                      setPage(1);
                    }}
                  >
                    <SelectTrigger className="w-full bg-white dark:bg-card border-gray-300 dark:border-border">
                      <SelectValue placeholder={t("search_regions_placeholder", "Regions")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("search_all_regions", "All Regions")}</SelectItem>
                      {armeniaRegions.map(r => (
                        <SelectItem key={r.id} value={r.id}>
                          {i18n.language === 'fa' ? r.nameFa : i18n.language === 'am' ? r.nameAm : r.nameEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {regionId && selectedRegion && selectedRegion.cities.length > 0 && (
                  <div>
                    <Select
                      value={cityId}
                      onValueChange={(val) => { setCityId(val === "all" ? "" : val); setPage(1); }}
                    >
                      <SelectTrigger className="w-full bg-white dark:bg-card border-gray-300 dark:border-border">
                        <SelectValue placeholder={t("search_city_placeholder", "City")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t("search_all_cities", "All Cities")}</SelectItem>
                        {selectedRegion.cities.map(c => (
                          <SelectItem key={c.id} value={c.id}>
                            {i18n.language === 'fa' ? c.nameFa : i18n.language === 'am' ? c.nameAm : c.nameEn}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-lg text-gray-900 dark:text-foreground mb-4">{t("search_skills", "Skills")}</h3>
              <MultiSelect
                options={skillOptions}
                selected={skills}
                onChange={(vals) => { setSkills(vals); setPage(1); }}
                allowCreate={false}
                placeholder={t("search_skills_any", "All skills")}
                searchPlaceholder={t("search_skills_search", "Search skills...")}
                emptyText={t("search_skills_empty", "No skills found.")}
                className="bg-white dark:bg-card border-gray-300 dark:border-border"
              />
            </div>

            <div>
              <h3 className="font-semibold text-lg text-gray-900 dark:text-foreground mb-4">{t("search_rating", "Rating")}</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="min-rating" className="text-xs text-gray-500 dark:text-gray-400">{t("search_from", "From")}</Label>
                  <Select
                    value={minRating === undefined ? "any" : String(minRating)}
                    onValueChange={(val) => {
                      const v = val === "any" ? undefined : Number(val);
                      setMinRating(v);
                      if (v !== undefined && maxRating !== undefined && maxRating < v) setMaxRating(undefined);
                      setPage(1);
                    }}
                  >
                    <SelectTrigger id="min-rating" className="w-full bg-white dark:bg-card border-gray-300 dark:border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="any">{t("search_any", "Any")}</SelectItem>
                      {ratingSteps.filter((r) => r < 5).map((r) => (
                        <SelectItem key={r} value={String(r)}>★ {r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="max-rating" className="text-xs text-gray-500 dark:text-gray-400">{t("search_to", "To")}</Label>
                  <Select
                    value={maxRating === undefined ? "any" : String(maxRating)}
                    onValueChange={(val) => { setMaxRating(val === "any" ? undefined : Number(val)); setPage(1); }}
                  >
                    <SelectTrigger id="max-rating" className="w-full bg-white dark:bg-card border-gray-300 dark:border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="any">{t("search_any", "Any")}</SelectItem>
                      {ratingSteps.filter((r) => minRating === undefined || r >= minRating).map((r) => (
                        <SelectItem key={r} value={String(r)}>★ {r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Brigades have no price of their own - it's agreed per order. */}
            {mode === "masters" && (
            <div>
              <h3 className="font-semibold text-lg text-gray-900 dark:text-foreground mb-4">{t("search_price", "Price")}</h3>
              <div className="space-y-3">
                <Select
                  value={priceUnit}
                  onValueChange={(val) => { setPriceUnit(val === "sqm" ? "sqm" : "daily"); setPage(1); }}
                >
                  <SelectTrigger aria-label={t("search_price_unit", "Price unit")} className="w-full bg-white dark:bg-card border-gray-300 dark:border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">{t("profile_price_daily")}</SelectItem>
                    <SelectItem value="sqm">{t("profile_price_sqm")}</SelectItem>
                  </SelectContent>
                </Select>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={minPriceInput}
                    onChange={(e) => setMinPriceInput(e.target.value)}
                    placeholder={t("search_price_min", "Min")}
                    aria-label={t("search_price_min", "Min")}
                    className="bg-white dark:bg-card border-gray-300 dark:border-border"
                  />
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={maxPriceInput}
                    onChange={(e) => setMaxPriceInput(e.target.value)}
                    placeholder={t("search_price_max", "Max")}
                    aria-label={t("search_price_max", "Max")}
                    className="bg-white dark:bg-card border-gray-300 dark:border-border"
                  />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">{t("currency_amd", "AMD")}</p>
              </div>
            </div>
            )}

            {hasExtraFilters && (
              <Button variant="outline" className="w-full" onClick={clearFilters}>
                <X className="w-4 h-4 me-2" />
                {t("search_clear_filters", "Clear filters")}
              </Button>
            )}
          </div>

          {/* Right Content */}
          <div className="flex-1 space-y-6">
            {/* Masters / Brigades switch + sort bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div role="tablist" className="inline-flex rounded-lg bg-gray-100 dark:bg-zinc-900 p-1">
                {([
                  { key: "masters", label: t("search_tab_masters", "Masters"), icon: User },
                  { key: "brigades", label: t("search_tab_brigades", "Brigades"), icon: Users },
                ] as const).map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={mode === key}
                    onClick={() => switchMode(key)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors",
                      mode === key
                        ? "bg-white dark:bg-zinc-800 text-brand shadow-sm"
                        : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-foreground",
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <Label htmlFor="sort-by" className="text-sm text-gray-600 dark:text-gray-400 shrink-0">
                  {t("search_sort_by", "Sort by")}
                </Label>
                <Select
                  value={sortBy}
                  onValueChange={(val) => {
                    setSortBy(val === "rating" || val === "members" || val === "jobs" ? val : "relevance");
                    setPage(1);
                  }}
                >
                  <SelectTrigger id="sort-by" className="w-48 bg-white dark:bg-card border-gray-300 dark:border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="relevance">{t("search_sort_relevance", "Relevance")}</SelectItem>
                    <SelectItem value="rating">{t("search_sort_rating", "Highest rated")}</SelectItem>
                    {mode === "brigades" && (
                      <>
                        <SelectItem value="members">{t("search_sort_members", "Largest team")}</SelectItem>
                        <SelectItem value="jobs">{t("search_sort_jobs", "Most jobs done")}</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-brand" />
              </div>
            ) : isError ? (
              <div className="bg-red-50 text-red-600 p-4 rounded-lg text-center">
                {t("search_failed", "Failed to load search results.")}
              </div>
            ) : resultCount === 0 ? (
              <div className="bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 p-12 rounded-xl text-center">
                <p className="text-gray-500 dark:text-gray-400 text-lg">
                  {mode === "brigades"
                    ? t("search_no_brigades", "No brigades found matching your criteria.")
                    : t("search_no_results", "No masters found matching your criteria.")}
                </p>
              </div>
            ) : mode === "brigades" ? (
              brigades.map((brigade) => (
                <BrigadeSearchCard
                  key={brigade.id}
                  brigade={brigade}
                  getSkillName={getLocalizedSkillName}
                  currentUserId={user?.id}
                />
              ))
            ) : (
              <>
                {masters.map((master: Master) => {
                  const isCurrentUser = user?.id === master.id;

                  return (
                    <div
                      key={master.id}
                      onClick={cardLink(`/masters/${master.id}`)}
                      className={`group/card cursor-pointer bg-gray-100 dark:bg-zinc-900 rounded-xl overflow-hidden flex flex-col md:flex-row p-6 md:p-8 relative transition-shadow hover:shadow-md ${isCurrentUser ? 'ring-2 ring-brand' : ''}`}
                    >
                      {isCurrentUser && (
                        <div className="absolute top-0 end-0 bg-brand text-white text-xs font-bold px-3 py-1 rounded-bl-lg z-10 shadow-sm">
                          {t("profile_this_is_you", "Your Profile")}
                        </div>
                      )}
                      {!isCurrentUser && (
                        <FavoriteButton kind="master" id={master.id} className="absolute top-3 end-3 z-10" />
                      )}

                      {/* Brigade Badge */}
                      {(() => {
                        const brigade = (master as any).ownedBrigades?.[0] || (master as any).brigadeMemberships?.[0]?.brigade;
                        if (!brigade) return null;
                        return (
                          <div className="absolute top-0 start-0 z-10">
                            <Link to={`/brigades/${brigade.id}`} className="bg-brand/10 text-brand hover:bg-brand/20 text-xs font-bold px-4 py-1.5 rounded-br-lg shadow-sm transition-colors flex items-center gap-1 border-b border-r border-brand/20">
                              <span className="uppercase text-[10px] opacity-70">{t("brigade_label", "Brigade")}:</span> <span className='text-[10px]'>{brigade.name}</span>
                            </Link>
                          </div>
                        );
                      })()}

                      {/* Profile Image */}
                      <div className="w-full md:w-48 shrink-0 flex flex-col items-center mb-6 md:mb-0 md:me-6">
                        <div className="relative">
                          <Link to={`/masters/${master.id}`} className="w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden block shadow-sm bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 hover:opacity-90 transition-opacity">
                            <img
                              src={master.avatarUrl ? getImageUrl(master.avatarUrl) || "" : "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=600"}
                              alt={master.name || "Master"}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.src = "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=600";
                              }}
                            />
                          </Link>
                          {/* Online Indicator Dot */}
                          <div
                            className={cn(
                              "absolute top-2 start-2 w-4 h-4 border-2 border-white rounded-full",
                              master.isOnline ? "bg-green-500" : "bg-gray-400"
                            )}
                            title={master.isOnline ? t("online", "Online") : t("offline", "Offline")}
                          ></div>
                        </div>
                      </div>

                      {/* Profile Info */}
                      <div className="flex-1 flex flex-col justify-center">
                        <Link to={`/masters/${master.id}`} className="block w-max hover:text-brand group-hover/card:text-brand transition-colors">
                          <h2 className="text-xl font-bold text-gray-900 dark:text-foreground mb-1">
                            {master.name || t("search_unnamed_master", "Unnamed Master")}
                          </h2>
                        </Link>
                        <p className="text-gray-700 dark:text-gray-300 font-medium mb-3">
                          {getLocalizedSkills(master.userInfo?.skills) || t("search_no_skills", "No specific skills listed")}
                          {formatAllLocations(master.userInfo, i18n.language) && (
                            <span className="text-gray-500 dark:text-gray-400 ms-2 font-normal">
                              {formatAllLocations(master.userInfo, i18n.language)}
                            </span>
                          )}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm mb-4">
                          {master.userInfo?.priceValue && (
                            <div className="text-gray-600 dark:text-gray-400 font-medium">
                              {t("search_minimal_price", "Minimal price")} {master.userInfo.priceValue} {t("currency_amd", "AMD")}/{master.userInfo.pricingFormat === 'daily' ? t("search_per_day", "day") : master.userInfo.pricingFormat === 'sqm' ? t("search_per_sqm", "sqm") : t("search_per_hr", "hr")}
                            </div>
                          )}

                          {(master.reviewsCount ?? 0) > 0 ? (
                            <div className="flex items-center text-orange-500 font-medium">
                              <Star className="w-4 h-4 fill-current me-1" />
                              {master.rating?.toFixed(1)}
                              <span className="text-gray-500 dark:text-gray-400 ms-1 font-normal">
                                ({master.reviewsCount})
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center text-gray-400 font-normal">
                              <Star className="w-4 h-4 me-1" />
                              {t("search_no_reviews", "No reviews yet")}
                            </div>
                          )}

                          {isTopRated(master.rating, master.reviewsCount) && (
                            <div className="flex items-center text-orange-500 font-medium">
                              <Award className="w-4 h-4 me-1" />
                              {t("search_top_rated", "Top Rated")}
                            </div>
                          )}

                          {master.availability === "AVAILABLE" && (
                            <div className="flex items-center text-green-600 font-medium">
                              <CheckCircle2 className="w-4 h-4 me-1" />
                              {t("search_available_now", "Available now")}
                            </div>
                          )}
                          {master.availability === "HALF_BUSY" && (
                            <div className="flex items-center text-amber-600 font-medium">
                              <Clock className="w-4 h-4 me-1" />
                              {t("search_half_busy", "Partially busy")}
                            </div>
                          )}
                        </div>

                        {/* Tags */}
                        {master.userInfo?.skills && master.userInfo.skills.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-4">
                            {master.userInfo.skills.slice(0, 6).map((skill: string) => (
                              <span key={skill} className="bg-gray-200 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 text-xs px-2.5 py-1 rounded-md font-medium">
                                {getLocalizedSkillName(skill)}
                              </span>
                            ))}
                            {master.userInfo.skills.length > 6 && (
                              <span className="bg-gray-200 text-gray-700 text-xs px-2.5 py-1 rounded-md font-medium">
                                +{master.userInfo.skills.length - 6}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="bg-white dark:bg-zinc-800/50 rounded-lg p-4 border border-gray-100 dark:border-zinc-700 shadow-sm">
                          <h3 className="font-semibold text-gray-900 dark:text-foreground text-sm mb-1">{t("search_about_me", "About me")}</h3>
                          <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed line-clamp-3">
                            {master.userInfo?.about || t("search_about_default", "Research and brainstorm. Think about your background, education, awards, skills and other attributes...")}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-8 pt-8 border-t border-gray-100">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>

                <div className="flex items-center gap-1">
                  {[...Array(totalPages)].map((_, i) => {
                    const pageNum = i + 1;
                    if (
                      pageNum === 1 ||
                      pageNum === totalPages ||
                      (pageNum >= page - 1 && pageNum <= page + 1)
                    ) {
                      return (
                        <Button
                          key={pageNum}
                          variant={page === pageNum ? "default" : "ghost"}
                          size="sm"
                          className={`w-9 h-9 ${page === pageNum ? "bg-brand hover:bg-brand/90 text-white" : ""}`}
                          onClick={() => setPage(pageNum)}
                        >
                          {pageNum}
                        </Button>
                      );
                    } else if (
                      pageNum === page - 2 ||
                      pageNum === page + 2
                    ) {
                      return (
                        <div key={pageNum} className="w-9 h-9 flex items-center justify-center text-slate-400">
                          <MoreHorizontal className="h-4 w-4" />
                        </div>
                      );
                    }
                    return null;
                  })}
                </div>

                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
