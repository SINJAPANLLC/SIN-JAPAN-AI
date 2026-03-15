const PRIVATE_IP_RE = /^(::1|127\.|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|::ffff:127\.|fd|fc)/i;

export interface GeoLocation {
  country: string;
  countryCode: string;
  city: string;
  region: string;
  flag: string;
  display: string;
}

const FLAG_MAP: Record<string, string> = {
  JP: "🇯🇵", US: "🇺🇸", GB: "🇬🇧", CN: "🇨🇳", KR: "🇰🇷", DE: "🇩🇪",
  FR: "🇫🇷", AU: "🇦🇺", CA: "🇨🇦", SG: "🇸🇬", TW: "🇹🇼", HK: "🇭🇰",
  IN: "🇮🇳", BR: "🇧🇷", RU: "🇷🇺", NL: "🇳🇱", IT: "🇮🇹", ES: "🇪🇸",
  MX: "🇲🇽", ID: "🇮🇩", TH: "🇹🇭", VN: "🇻🇳", MY: "🇲🇾", PH: "🇵🇭",
  SE: "🇸🇪", NO: "🇳🇴", DK: "🇩🇰", FI: "🇫🇮", CH: "🇨🇭", AT: "🇦🇹",
  BE: "🇧🇪", PL: "🇵🇱", CZ: "🇨🇿", PT: "🇵🇹", TR: "🇹🇷", SA: "🇸🇦",
  AE: "🇦🇪", ZA: "🇿🇦", EG: "🇪🇬", NG: "🇳🇬", AR: "🇦🇷", CL: "🇨🇱",
  NZ: "🇳🇿", IE: "🇮🇪", IL: "🇮🇱", UA: "🇺🇦", GR: "🇬🇷", HU: "🇭🇺",
};

function getFlag(code: string): string {
  return FLAG_MAP[code?.toUpperCase()] ?? "🌐";
}

function isPrivateIp(ip: string): boolean {
  if (!ip) return true;
  return PRIVATE_IP_RE.test(ip);
}

export async function resolveGeoLocation(ip: string): Promise<GeoLocation | null> {
  if (!ip || isPrivateIp(ip)) {
    return {
      country: "ローカル",
      countryCode: "",
      city: "localhost",
      region: "",
      flag: "🖥️",
      display: "ローカル接続",
    };
  }

  const cleanIp = ip.startsWith("::ffff:") ? ip.slice(7) : ip;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    const res = await fetch(`https://ipwho.is/${cleanIp}`, {
      signal: controller.signal,
      headers: { "User-Agent": "SinJapanAI/1.0" },
    });
    clearTimeout(timeout);

    if (!res.ok) return null;
    const data = await res.json() as any;

    if (!data.success) return null;

    const countryCode = (data.country_code ?? "").toUpperCase();
    const country = data.country ?? "";
    const city = data.city ?? "";
    const region = data.region ?? "";
    const flag = getFlag(countryCode);
    const display = [flag, city, region ? `(${region})` : "", country].filter(Boolean).join(" ");

    return { country, countryCode, city, region, flag, display };
  } catch {
    return null;
  }
}
