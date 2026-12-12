import type { ReactNode } from "react";

export interface IllustrationProps {
  src: string;
  width: number;
  height: number;
  alt: string;
  className?: string;
  framed?: boolean;
  children?: ReactNode;
}

type Kind = "hero" | "section" | "callout";

function Illustration({
  kind, src, width, height, alt, className, framed, children,
}: IllustrationProps & { kind: Kind }) {
  const classes = ["syd-illustration", `syd-illustration--${kind}`, className];
  return (
    <figure className={classes.filter(Boolean).join(" ")} data-syd-framed={framed || undefined}>
      {/* Static, local SVGs have no raster variants or image optimizer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        width={width}
        height={height}
        alt={alt}
        decoding="async"
        loading={kind === "hero" ? "eager" : "lazy"}
        fetchPriority={kind === "hero" ? "high" : undefined}
      />
      {children != null && <figcaption>{children}</figcaption>}
    </figure>
  );
}

export function HeroIllustration(props: IllustrationProps) {
  return <Illustration {...props} kind="hero" />;
}

export function SectionIllustration(props: IllustrationProps) {
  return <Illustration {...props} kind="section" />;
}

export function IllustratedCallout(props: IllustrationProps) {
  return <Illustration {...props} kind="callout" />;
}
