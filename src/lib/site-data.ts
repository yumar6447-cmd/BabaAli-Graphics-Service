import { createPublicSupabaseClient } from "@/lib/supabase/public";
import {
  DEFAULT_SITE_SETTINGS,
  TEN_CLASSES_FALLBACK,
} from "@/lib/courses-catalog";
import type { CourseItem, SiteSettings } from "@/lib/types";

export async function getPublicSiteSettings(): Promise<SiteSettings> {
  try {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return DEFAULT_SITE_SETTINGS;

    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .single();

    if (error || !data) return DEFAULT_SITE_SETTINGS;

    return {
      ...DEFAULT_SITE_SETTINGS,
      ...data,
      phones: Array.isArray(data.phones)
        ? data.phones
        : DEFAULT_SITE_SETTINGS.phones,
      faqs: Array.isArray(data.faqs) ? data.faqs : DEFAULT_SITE_SETTINGS.faqs,
    } as SiteSettings;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function getPublishedCourses(): Promise<CourseItem[]> {
  try {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return TEN_CLASSES_FALLBACK;

    const { data, error } = await supabase
      .from("courses")
      .select("*")
      .eq("is_published", true)
      .order("sort_order", { ascending: true });

    if (error || !data || data.length === 0) return TEN_CLASSES_FALLBACK;
    return data as CourseItem[];
  } catch {
    return TEN_CLASSES_FALLBACK;
  }
}
