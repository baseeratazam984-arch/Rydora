import { initials } from "@/lib/format";

const SIZES = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-14 w-14 text-base",
  xl: "h-20 w-20 text-xl",
  "2xl": "h-24 w-24 text-2xl",
};

export default function Avatar({
  src,
  name = "",
  size = "md",
  ring = false,
  online,
  className = "",
}) {
  const dimension = SIZES[size] || SIZES.md;
  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name ? `${name} avatar` : "Avatar"}
          className={`${dimension} rounded-full border border-line object-cover ${ring ? "ring-2 ring-gold/60 ring-offset-2 ring-offset-ink" : ""}`}
        />
      ) : (
        <span
          className={`${dimension} grid place-items-center rounded-full border border-gold/25 bg-gradient-to-br from-gold/25 to-gold/5 font-display font-bold text-gold-light ${ring ? "ring-2 ring-gold/60 ring-offset-2 ring-offset-ink" : ""}`}
          aria-label={name || "Avatar"}
        >
          {initials(name) || "R"}
        </span>
      )}
      {online !== undefined ? (
        <span
          className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-ink ${online ? "bg-success" : "bg-muted"}`}
          title={online ? "Online" : "Offline"}
        />
      ) : null}
    </span>
  );
}
