import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function notifStyle(message = "") {
  if (message.startsWith("Waspada hujan")) {
    return { cls: "bg-[#FEF3C7] text-[#78350F] border border-[#FCD34D]", icon: "rainy" };
  }
  if (message.startsWith("Cuaca panas")) {
    return { cls: "bg-[#FFEDD5] text-[#9A3412] border border-[#FDBA74]", icon: "wb_sunny" };
  }
  return { cls: "bg-[#DCE9FF] text-[#0B357A] border border-[#93C5FD]", icon: "notifications" };
}

export function weatherInfo(code) {
  if (code === 0) return { label: "Cerah", icon: "wb_sunny", tip: "Cuaca cerah, cocok untuk aktivitas luar." };
  if (code <= 3) return { label: "Cerah Berawan", icon: "partly_cloudy_day", tip: "Cuaca cukup bersahabat hari ini." };
  if (code <= 48) return { label: "Berkabut", icon: "foggy", tip: "Jarak pandang agak terbatas, hati-hati di jalan." };
  if (code <= 67) return { label: "Hujan", icon: "rainy", tip: "Berpeluang hujan, siapkan payung sebelum keluar." };
  if (code <= 82) return { label: "Hujan Deras", icon: "thunderstorm", tip: "Hujan lebat berpotensi turun, bawa jas hujan." };
  return { label: "Badai Petir", icon: "thunderstorm", tip: "Waspada badai petir, utamakan berteduh." };
}

export function RainGauge({ percent = 0 }) {
  const pct = Math.max(0, Math.min(100, Number(percent) || 0));
  const arcLen = 219.91;
  const offset = (arcLen * (1 - pct / 100)).toFixed(2);
  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg className="w-40 h-24 overflow-visible" viewBox="0 0 180 100" fill="none">
        <path d="M 20 86 A 70 70 0 0 1 160 86" stroke="#DBEAFE" strokeWidth="12" strokeLinecap="round" />
        <path
          d="M 20 86 A 70 70 0 0 1 160 86"
          stroke="#175CD3"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={arcLen}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute bottom-2 font-display text-2xl font-semibold tabular-nums">{pct}%</span>
    </div>
  );
}

export function SunArc({ sunrise, sunset, currentTime }) {
  const formatHm = (iso) => (iso ? iso.slice(11, 16) : "--:--");
  const toMin = (iso) => {
    if (!iso || iso.length < 16) return null;
    return Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
  };

  const sr = toMin(sunrise);
  const ss = toMin(sunset);
  const now = toMin(currentTime);
  let t = 0.5;
  if (sr !== null && ss !== null && now !== null && ss > sr) {
    t = Math.max(0, Math.min(1, (now - sr) / (ss - sr)));
  }

  const angle = Math.PI * (1 - t);
  const sx = (110 + 82 * Math.cos(angle)).toFixed(1);
  const sy = (68 - 56 * Math.sin(angle)).toFixed(1);

  return (
    <div className="flex flex-col gap-2">
      <svg className="w-full h-20" viewBox="0 0 220 82" fill="none">
        <line x1="14" y1="68" x2="206" y2="68" stroke="#C7DAF2" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M 28 68 A 82 56 0 0 1 192 68" stroke="#93C5FD" strokeWidth="2" strokeDasharray="5 5" />
        {t > 0 && (
          <path d={`M 28 68 A 82 56 0 0 1 ${sx} ${sy}`} stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
        )}
        <circle cx={sx} cy={sy} r="8" fill="#FEF3C7" />
        <circle cx={sx} cy={sy} r="5" fill="#FBBF24" stroke="#F59E0B" strokeWidth="1.5" />
      </svg>
      <div className="flex justify-between text-xs font-mono">
        <span>Terbit: {formatHm(sunrise)}</span>
        <span>Terbenam: {formatHm(sunset)}</span>
      </div>
    </div>
  );
}

export function HourlyChart({ hourly = [], unit = "C" }) {
  const data = hourly.map((h, i) => ({
    jam: i === 0 ? "Skrg" : h.time.slice(11, 16),
    suhu: unit === "F" ? Math.round((h.temperature * 9) / 5 + 32) : h.temperature,
  }));

  return (
    <div className="w-full h-52">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 16, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="suhuFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#175CD3" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#175CD3" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis dataKey="jam" tick={{ fontSize: 11, fill: "#3D4F70" }} />
          <YAxis tick={{ fontSize: 11, fill: "#3D4F70" }} unit="°" domain={["auto", "auto"]} />
          <Tooltip formatter={(v) => [`${v}°${unit}`, "Suhu"]} />
          <Area type="monotone" dataKey="suhu" stroke="#175CD3" strokeWidth={2.5} fill="url(#suhuFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
