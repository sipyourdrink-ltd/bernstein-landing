import type { Metadata, Viewport } from "next";
import { OrganizationJsonLd } from "@/components/seo/OrganizationJsonLd";
import { inter, jetbrainsMono, sourceSerif } from "@/lib/fonts";
import { OPERATOR_EXCLUDE_INLINE_SCRIPT, UMAMI_BEFORE_SEND } from "@/lib/analytics/disable";
import { OutboundClicks } from "@/components/site/OutboundClicks";
import "@/styles/syd-tokens.css";
import "@/styles/globals.css";
import "@/styles/ux-typography.css";
import "@/styles/ux-layout.css";
import "@/styles/ux-cards.css";
import "@/styles/ux-editorial.css";
import "@/styles/ux-blog.css";
import "@/styles/ux-ask.css";
import "@/styles/ux-docs-bot.css";
import "@/styles/ux-sponsors.css";
/* Loaded LAST so its .v2-* selectors can override the older hero/pipeline
   rules should any class collide. (None do today; defensive.) */
import "@/styles/ux-redesign.css";
/* /cost token-bill calculator. Scoped under .cost-* so it never collides
   with v2-* or the older classes. */
import "@/styles/ux-cost.css";
/* /tools/* (agent-md-bench + orchestra picker).
   Scoped under .amd-* / .orch-* - never collides with cost-*, v2-*. */
import "@/styles/ux-tools.css";
/* Sponsor strip, social proof, watch CTA, RSS links, and status strips.
   Scoped under .sponsor-strip-fold / .social-proof-strip /
   .watch-cta / .rss-subscribe-link / .beta-notice. */
import "@/styles/ux-conv.css";

const SITE_URL = "https://bernstein.run";

/* One description string for the SERP snippet, the OG card, and the
   Twitter card. Kept as a single const so the three can never drift
   apart again - they had, and each carried a different agent count. */
const SITE_DESCRIPTION =
  "An open-source governance layer for AI agents. Policy as code for approvals and records, enforced around Claude Code, Codex, Gemini CLI and others.";

export const viewport: Viewport = {
  /* Cream paper background - matches --bg-paper. Hex fallback for browsers
     that ignore OKLCH in <meta theme-color>. */
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#0D1117" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Bernstein - an open-source governance layer for AI agents",
    template: "%s | Bernstein",
  },
  description: SITE_DESCRIPTION,
  authors: [{ name: "Alex Chernysh", url: "https://alexchernysh.com" }],
  creator: "Alex Chernysh",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "Bernstein",
    title: "Bernstein - an open-source governance layer for AI agents",
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/brand/spines/social-light.png",
        width: 1280,
        height: 640,
        alt: "Bernstein - an open-source governance layer for AI agents: Claude Code, Codex, Gemini CLI, and others, with runs a reviewer can verify offline",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@alex_chernysh",
    creator: "@alex_chernysh",
    title: "Bernstein - an open-source governance layer for AI agents",
    description: SITE_DESCRIPTION,
    images: ["/brand/spines/social-light.png"],
  },
  icons: {
    icon: [
      { url: "/brand/spines/favicon.svg", type: "image/svg+xml" },
      { url: "/brand/spines/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/brand/spines/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    shortcut: "/brand/spines/favicon.ico",
    apple: {
      url: "/brand/spines/favicon-180.png",
      sizes: "180x180",
      type: "image/png",
    },
  },
  manifest: "/manifest.json",
  alternates: {
    canonical: SITE_URL,
    types: {
      /* Single emitter per alternate target. The head below used to
         carry a second hand-written <link rel="alternate"
         type="application/rss+xml"> for the same feed, so the served
         document declared the feed twice (once relative, once
         absolute) with only one of them titled. Next resolves the
         relative href against metadataBase, so the rendered tag is the
         absolute https://bernstein.run/rss.xml and keeps the title. */
      "application/rss+xml": [{ url: "/rss.xml", title: "Bernstein Blog" }],
      "text/markdown": "/llms.txt",
    },
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "default",
    "mobile-web-app-capable": "yes",
    "msapplication-TileColor": "#f4ecdc",
    "format-detection": "telephone=no",
    "ai-content": "https://bernstein.run/llms.txt",
    "ai-content-full": "https://bernstein.run/llms-full.txt",
    "agent-card": "https://bernstein.run/.well-known/agent-card.json",
    "mcp-server": "https://bernstein.run/.well-known/mcp/server-card.json",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-product="bernstein"
      className={`${sourceSerif.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        {/* No explicit <head> element.
            A `<head>` rendered as a host element makes React reconcile its
            children by position, and the elements it lands among are Next's
            own font preloads and stylesheets. Anything that inserts a node
            into <head> ahead of those - a CDN HTML rewrite, a corporate
            proxy, a browser extension - shifts every following node by one
            and the whole document fails to hydrate.

            That is not hypothetical: the edge in front of this site began
            injecting a `<script type="module">` immediately after the
            viewport meta, and every page threw React #418 and re-inserted a
            second copy of the analytics tag. Injecting the same node at the
            END of <head> hydrated cleanly, which is what identifies the
            cause as position rather than the node itself.

            Rendered from <body> instead, these are hoistable resources:
            React lifts the <link>s into <head> and matches them by identity
            on hydration, so a foreign node among them is simply a node React
            does not own. The inline script stays in <body>, which is where
            it has to run anyway - during parse, before the deferred tracker
            below it. */}
        {/* Warm DNS + TLS for the self-hosted Umami endpoint.
              Preconnecting early shaves ~80-200ms off the first analytics
              request and unblocks LCP/FCP on cold connections. */}
        {process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID ? (
          <link
            rel="preconnect"
            href="https://analytics.bernstein.run"
            crossOrigin="anonymous"
          />
        ) : null}
        {/* The RSS <link> is emitted once, from
              metadata.alternates.types above. A duplicate hand-written tag
              used to sit here as belt-and-braces for older readers; it
              shipped a second rss+xml declaration for the same feed with a
              different href form, which readers and link-graph parsers
              counted as two feeds. */}
        {/* AIO / llmstxt.org v2: describedby pointer to /llms.txt plus
              compact (/llms-ctx.txt) and extended (/llms-full.txt)
              LLM context alternates. Hoisted into <head> by React. */}
        <link
          rel="describedby"
          type="text/plain"
          href="/llms.txt"
        />
        <link
          rel="alternate"
          type="text/plain"
          href="/llms-ctx.txt"
          title="Bernstein Compact LLM Context"
        />
        <link
          rel="alternate"
          type="text/markdown"
          href="/llms-full.txt"
          title="Bernstein - full technical reference for LLMs"
        />
        {/* Author identity - signals crawler/LLM graph connections.
              `rel="author"` is emitted once, by metadata.authors above (a
              hand-written copy here made it two identical tags); the
              rel="me" set stays hand-written because Next has no
              metadata field for it. */}
        <link rel="me" href="https://alexchernysh.com" />
        <link rel="me" href="https://github.com/chernistry" />
        <link rel="me" href="https://x.com/alex_chernysh" />
        {/* Analytics before-send hook (opt-out, GPC/DNT, UTM-only URL scrub) -
              the tracker below calls it before every request. Setting
              `umami:disabled` or `umami.disabled` in localStorage (or
              sending Global Privacy Control / Do Not Track) causes the hook
              to return null so the browser sends nothing. It must parse
              before the deferred tracker boots. */}
        <script
          dangerouslySetInnerHTML={{ __html: OPERATOR_EXCLUDE_INLINE_SCRIPT }}
        />
        {/* Umami self-host (analytics.bernstein.run) - page views plus
              `outbound-click` and `install-snippet-copy` from <OutboundClicks />.
              Defer-loaded; zero impact on LCP. UUID lives in
              NEXT_PUBLIC_UMAMI_WEBSITE_ID (build-time env var) so a
              registration in the Umami DB is the single source of truth
              and Caddy/compose can swap it without a source patch. When
              the env var is unset we skip emitting the tag entirely
              instead of falling back to a hardcoded UUID, so a
              mis-configured staging build can't silently contaminate the
              production dashboard (BUG-AUDIT 2026-05-09). `data-domains`
              pins collection strictly to `bernstein.run` (redirect-only
              domains, localhost, previews, and forks are dropped). */}
        {process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID ? (
          <script
            defer
            src="https://analytics.bernstein.run/script.js"
            data-website-id={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID}
            data-domains="bernstein.run"
            data-do-not-track="true"
            data-exclude-hash="true"
            data-before-send={UMAMI_BEFORE_SEND}
          />
        ) : null}
        <OutboundClicks />
        {children}
        {/* Organization JSON-LD lives at the layout level so every page
              (landing, blog, blog post, llms.txt-ish surfaces) emits a
              consistent publisher node. SoftwareApplication is page-level
              because it only describes the landing surface. */}
        <OrganizationJsonLd />
      </body>
    </html>
  );
}
