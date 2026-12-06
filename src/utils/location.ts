import { armeniaRegions } from '@/lib/armenia-regions';
import { getLocalizedName } from './localization';

export interface PlaceRef {
  regionId?: string | null;
  cityId?: string | null;
}

/** "City, Region", or just "Region"; "" if the region is unknown. */
export const formatLocation = (place: PlaceRef | null | undefined, language: string): string => {
  const region = place?.regionId ? armeniaRegions.find((r) => r.id === place.regionId) : undefined;
  if (!region) return '';
  const regionName = getLocalizedName(region, language);
  const city = place?.cityId ? region.cities.find((c) => c.id === place.cityId) : undefined;
  return city ? `${getLocalizedName(city, language)}, ${regionName}` : regionName;
};

/** The main location first, then every additional one, all formatted. */
export const getAllLocations = (
  userInfo: (PlaceRef & { additionalLocations?: unknown }) | null | undefined,
  language: string,
): string[] => {
  if (!userInfo) return [];
  const extras = Array.isArray(userInfo.additionalLocations)
    ? (userInfo.additionalLocations as PlaceRef[])
    : [];
  return [userInfo, ...extras].map((p) => formatLocation(p, language)).filter(Boolean);
};

/** All of a master's locations on one line, e.g. "Yerevan · Gyumri, Shirak". */
export const formatAllLocations = (
  userInfo: (PlaceRef & { additionalLocations?: unknown }) | null | undefined,
  language: string,
): string => getAllLocations(userInfo, language).join(' · ');
