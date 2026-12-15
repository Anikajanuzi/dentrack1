/**
 * Class names for the public website, written as Tailwind utilities so that nothing here can
 * affect the application: utilities are generated per use and carry no global selectors.
 * (This project's build treats every .css file as a global stylesheet, so a CSS module would
 * not stay scoped.) Colours come from the existing design tokens.
 *
 * `site-dark` marks a navy band; text styles adapt inside it through the `[.site-dark_&]` variant.
 */
const focus = "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ring";
const btn = `inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-[1.4rem] text-[0.975rem] font-semibold transition-colors ${focus}`;

export const s = {
  site: "bg-surface text-[16px] leading-[1.6] text-ink",
  container: "mx-auto w-full max-w-[1200px] px-5 sm:px-8",

  display: "font-display text-[clamp(2.5rem,1.2rem+4.4vw,4.5rem)] font-[650] leading-[1.02] tracking-[-0.038em] text-balance",
  h2: "font-display text-[clamp(1.9rem,1.2rem+2.2vw,2.9rem)] font-[650] leading-[1.06] tracking-[-0.03em] text-balance",
  h3: "font-display text-[1.3rem] font-semibold leading-[1.2] tracking-[-0.015em]",
  lead: "max-w-[36rem] text-[clamp(1.05rem,0.98rem+0.3vw,1.2rem)] leading-[1.62] text-ink-2 [.site-dark_&]:text-[#b9c6d4]",
  body: "max-w-[34rem] text-ink-2 [.site-dark_&]:text-[#b9c6d4]",
  small: "text-[0.875rem] text-muted [.site-dark_&]:text-[#8ea0b5]",

  btnPrimary: `${btn} bg-primary text-primary-fg hover:bg-primary-hover`,
  btnSecondary: `${btn} border border-line-strong text-ink hover:border-ink-2 [.site-dark_&]:border-white/30 [.site-dark_&]:text-white [.site-dark_&]:hover:border-white/60`,
  link: `font-semibold text-primary underline decoration-1 underline-offset-4 hover:decoration-2 ${focus}`,

  onDark: "site-dark bg-navy text-[#e8eef5]",

  shot:
    "overflow-hidden rounded-[14px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_31_50/0.06),0_30px_60px_-28px_rgb(16_31_50/0.35)] " +
    "dark:shadow-[0_30px_60px_-28px_rgb(0_0_0/0.8)] [.site-dark_&]:border-white/10 [.site-dark_&]:shadow-[0_40px_80px_-30px_rgb(0_0_0/0.7)] " +
    "[&_img]:block [&_img]:h-auto [&_img]:w-full",
  phone: "rounded-[34px] bg-[#0d1826] p-2 shadow-[0_30px_60px_-24px_rgb(16_31_50/0.45)] [&_img]:block [&_img]:h-auto [&_img]:w-full [&_img]:rounded-[27px]",
} as const;
