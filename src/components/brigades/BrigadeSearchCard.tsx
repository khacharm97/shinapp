import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Award, Briefcase, CheckCircle2, Crown, MapPin, Star, Users } from "lucide-react";
import type { BrigadeSearchItem } from "@/types";
import { formatLocation, getImageUrl, isTopRated } from "@/utils";
import { useCardLink } from "@/lib/use-card-link";
import { CrewAvatar } from "./CrewAvatar";

const MAX_AVATARS = 4;
const MAX_SKILLS = 6;

interface Props {
  brigade: BrigadeSearchItem;
  getSkillName: (key: string) => string;
  /** Highlights the card when the current user owns or belongs to the brigade. */
  currentUserId?: string;
}

/**
 * The card leads with the brigade's own picture when the owner uploaded one,
 * with the whole crew (owner first) stacked under it. Without a picture it is
 * built from the crew: the owner's photo up front, members stacked beneath.
 * Team stats (size, rating, jobs done, who is free today) stand in for a price.
 */
export function BrigadeSearchCard({ brigade, getSkillName, currentUserId }: Props) {
  const { t, i18n } = useTranslation();
  const cardLink = useCardLink();
  const [imageFailed, setImageFailed] = useState(false);

  const isMine =
    !!currentUserId &&
    (brigade.owner.id === currentUserId || brigade.members.some((m) => m.id === currentUserId));
  const brigadeImage = !imageFailed && brigade.imageUrl ? getImageUrl(brigade.imageUrl) : null;
  // With a brigade picture the owner moves into the stacked row.
  const stacked = brigadeImage ? [brigade.owner, ...brigade.members] : brigade.members;
  const shownMembers = stacked.slice(0, MAX_AVATARS);
  const hiddenMembers = stacked.length - shownMembers.length;
  const locations = brigade.locations.map((p) => formatLocation(p, i18n.language)).filter(Boolean);

  return (
    <div
      onClick={cardLink(`/brigades/${brigade.id}`)}
      className={`group/card cursor-pointer bg-gray-100 dark:bg-zinc-900 rounded-xl overflow-hidden flex flex-col md:flex-row p-6 md:p-8 relative transition-shadow hover:shadow-md ${isMine ? "ring-2 ring-brand" : ""}`}
    >
      <div className="absolute top-0 start-0 bg-brand/10 text-brand text-[10px] font-bold uppercase px-4 py-1.5 rounded-br-lg border-b border-e border-brand/20 flex items-center gap-1">
        <Users className="w-3 h-3" />
        {t("brigade_label", "Brigade")}
      </div>

      {/* Brigade picture (or the owner) big, the rest of the crew stacked underneath */}
      <div className="w-full md:w-48 shrink-0 flex flex-col items-center mb-6 md:mb-0 md:me-6 mt-4 md:mt-2">
        {brigadeImage ? (
          <img
            src={brigadeImage}
            alt={brigade.name}
            className="w-32 h-24 md:w-40 md:h-28 rounded-xl object-cover shadow-sm bg-white dark:bg-zinc-800 border-2 border-white dark:border-zinc-700"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="relative">
            <CrewAvatar
              person={brigade.owner}
              className="size-24 md:size-28 shadow-sm bg-white dark:bg-zinc-800 border-2 border-white dark:border-zinc-700"
              textClassName="text-3xl md:text-4xl"
            />
            <div
              className="absolute -bottom-1 -end-1 w-8 h-8 rounded-full bg-amber-400 border-2 border-white dark:border-zinc-900 flex items-center justify-center shadow"
              title={t("brigade_owner", "Owner")}
            >
              <Crown className="w-4 h-4 text-white" />
            </div>
          </div>
        )}

        {stacked.length > 0 && (
          <div className="flex items-center -space-x-2 rtl:space-x-reverse mt-3">
            {shownMembers.map((m) => (
              <CrewAvatar
                key={m.id}
                person={m}
                className="size-9 border-2 border-gray-100 dark:border-zinc-900 bg-white dark:bg-zinc-800"
                textClassName="text-xs"
              />
            ))}
            {hiddenMembers > 0 && (
              <div className="w-9 h-9 rounded-full border-2 border-gray-100 dark:border-zinc-900 bg-gray-300 dark:bg-zinc-700 text-xs font-semibold text-gray-700 dark:text-gray-200 flex items-center justify-center">
                +{hiddenMembers}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 flex flex-col justify-center">
        <Link
          to={`/brigades/${brigade.id}`}
          className="block w-max max-w-full hover:text-brand group-hover/card:text-brand transition-colors"
        >
          <h2 className="text-xl font-bold text-gray-900 dark:text-foreground mb-1 truncate">{brigade.name}</h2>
        </Link>

        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
          {t("brigade_led_by", "Led by")}{" "}
          <Link to={`/masters/${brigade.owner.id}`} className="font-semibold text-gray-800 dark:text-gray-200 hover:text-brand">
            {brigade.owner.name || t("search_unnamed_master", "Unnamed Master")}
          </Link>
          {locations.length > 0 && (
            <span className="inline-flex items-center ms-3 text-gray-500 dark:text-gray-400">
              <MapPin className="w-3.5 h-3.5 me-1 shrink-0" />
              {locations.slice(0, 3).join(" · ")}
              {locations.length > 3 && ` +${locations.length - 3}`}
            </span>
          )}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm mb-4">
          <div className="flex items-center text-gray-700 dark:text-gray-300 font-medium">
            <Users className="w-4 h-4 me-1 text-gray-500" />
            {t("brigade_members_count", "Team of {{count}}", { count: brigade.membersCount })}
          </div>

          {brigade.reviewsCount > 0 ? (
            <div className="flex items-center text-orange-500 font-medium">
              <Star className="w-4 h-4 fill-current me-1" />
              {brigade.rating.toFixed(1)}
              <span className="text-gray-500 dark:text-gray-400 ms-1 font-normal">({brigade.reviewsCount})</span>
            </div>
          ) : (
            <div className="flex items-center text-gray-400 font-normal">
              <Star className="w-4 h-4 me-1" />
              {t("search_no_reviews", "No reviews yet")}
            </div>
          )}

          {isTopRated(brigade.rating, brigade.reviewsCount) && (
            <div className="flex items-center text-orange-500 font-medium">
              <Award className="w-4 h-4 me-1" />
              {t("search_top_rated", "Top Rated")}
            </div>
          )}

          {brigade.completedJobs > 0 && (
            <div className="flex items-center text-gray-700 dark:text-gray-300 font-medium">
              <Briefcase className="w-4 h-4 me-1 text-gray-500" />
              {t("brigade_jobs_done", "Jobs done: {{count}}", { count: brigade.completedJobs })}
            </div>
          )}

          {brigade.availableCount > 0 ? (
            <div className="flex items-center text-green-600 font-medium">
              <CheckCircle2 className="w-4 h-4 me-1" />
              {t("brigade_available_today", "{{available}} of {{total}} free today", {
                available: brigade.availableCount,
                total: brigade.membersCount,
              })}
            </div>
          ) : (
            <div className="flex items-center text-gray-500 font-medium">
              <CheckCircle2 className="w-4 h-4 me-1" />
              {t("brigade_busy_today", "Busy today")}
            </div>
          )}
        </div>

        {brigade.skills.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {brigade.skills.slice(0, MAX_SKILLS).map((skill) => (
              <span
                key={skill}
                className="bg-gray-200 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 text-xs px-2.5 py-1 rounded-md font-medium"
              >
                {getSkillName(skill)}
              </span>
            ))}
            {brigade.skills.length > MAX_SKILLS && (
              <span className="bg-gray-200 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 text-xs px-2.5 py-1 rounded-md font-medium">
                +{brigade.skills.length - MAX_SKILLS}
              </span>
            )}
          </div>
        )}

        <div className="bg-white dark:bg-zinc-800/50 rounded-lg p-4 border border-gray-100 dark:border-zinc-700 shadow-sm">
          <h3 className="font-semibold text-gray-900 dark:text-foreground text-sm mb-1">
            {t("brigade_about", "About the brigade")}
          </h3>
          <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed line-clamp-3">
            {brigade.about || t("brigade_no_about", "No description provided.")}
          </p>
        </div>
      </div>
    </div>
  );
}
