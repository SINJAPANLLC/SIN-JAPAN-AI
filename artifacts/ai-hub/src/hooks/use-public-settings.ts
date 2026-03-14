import { useQuery } from "@tanstack/react-query";

export interface PublicSettings {
  app_name?: string;
  social_x?: string;
  social_youtube?: string;
  social_linkedin?: string;
  social_instagram?: string;
  social_tiktok?: string;
  social_discord?: string;
  link_app_store?: string;
  link_google_play?: string;
}

export function usePublicSettings() {
  return useQuery<PublicSettings>({
    queryKey: ["public-settings"],
    queryFn: async () => {
      const res = await fetch("/api/public/settings");
      if (!res.ok) return {};
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });
}
