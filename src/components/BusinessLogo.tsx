/* eslint-disable @next/next/no-img-element */
import { Scissors } from "lucide-react";

/** Logo del negocio; si no tiene, muestra un ícono con su color. */
export function BusinessLogo({
  url,
  name,
  accentBg = "bg-blue-600",
  size = 48,
}: {
  url?: string;
  name: string;
  accentBg?: string;
  size?: number;
}) {
  const style = { width: size, height: size };
  if (url) {
    return (
      <img
        src={url}
        alt={name}
        style={style}
        className="shrink-0 rounded-2xl bg-white object-cover shadow-md"
      />
    );
  }
  return (
    <div
      style={style}
      className={`flex shrink-0 items-center justify-center rounded-2xl text-white shadow-md ${accentBg}`}
    >
      <Scissors style={{ width: size * 0.45, height: size * 0.45 }} />
    </div>
  );
}
