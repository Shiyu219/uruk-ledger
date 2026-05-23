/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";

const LOGO_SRC = "/logo.png";

type BrandLogoSize = "sm" | "md" | "hero";

const sizeClasses: Record<BrandLogoSize, string> = {
  sm: "h-10 w-10 max-h-10 max-w-10",
  md: "h-14 w-14 max-h-14 max-w-14",
  hero: "w-[min(320px,72vw)] max-w-[360px] h-auto",
};

interface BrandLogoProps {
  /** sm ≈ 40px (header), md ≈ 56px, hero ≈ 标题视觉宽度（仅 demo 等） */
  size?: BrandLogoSize;
  className?: string;
  alt?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = "md",
  className = "",
  alt = "乌鲁克的账本",
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    if (size === "hero") {
      return (
        <div
          className={`${sizeClasses.hero} flex justify-center items-center mx-auto ${className}`}
          role="img"
          aria-label={alt}
        >
          <span className="text-[#006A64] font-serif font-bold leading-none text-6xl">𓁹</span>
        </div>
      );
    }
    return (
      <div
        className={`${sizeClasses[size]} rounded-full bg-[#FFF1E6] border border-[#E7D2B0] flex items-center justify-center shrink-0 ${className}`}
        role="img"
        aria-label={alt}
      >
        <span
          className={`text-[#006A64] font-serif font-bold leading-none ${
            size === "sm" ? "text-lg" : "text-2xl"
          }`}
        >
          𓁹
        </span>
      </div>
    );
  }

  return (
    <img
      src={LOGO_SRC}
      alt={alt}
      onError={() => setFailed(true)}
      className={`${sizeClasses[size]} object-contain mx-auto ${size === "hero" ? "" : "shrink-0"} ${className}`}
    />
  );
};

interface BrandHeaderStackedProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  titleClassName?: string;
  subtitleClassName?: string;
  className?: string;
  badge?: React.ReactNode;
  /** md 默认小标；hero 用于 /demo 首页，logo 接近标题宽度 */
  logoSize?: "md" | "hero";
}

/** Centered logo above title — demo / register landing */
export const BrandHeaderStacked: React.FC<BrandHeaderStackedProps> = ({
  title,
  subtitle,
  titleClassName = "font-serif text-3xl font-bold text-[#231A0F] leading-tight",
  subtitleClassName = "text-sm text-[#8B7E66] font-serif max-w-xs mt-2",
  className = "",
  badge,
  logoSize = "md",
}) => (
  <div className={`flex flex-col items-center text-center w-full ${className}`}>
    {badge}
    {logoSize === "hero" ? (
      <div className="leading-none mb-3 w-full flex justify-center">
        <BrandLogo size="hero" />
      </div>
    ) : (
      <BrandLogo size="md" />
    )}
    <h1
      className={
        logoSize === "hero"
          ? `${titleClassName} m-0`
          : `mt-3 ${titleClassName}`
      }
    >
      {title}
    </h1>
    {subtitle ? <p className={subtitleClassName}>{subtitle}</p> : null}
  </div>
);
