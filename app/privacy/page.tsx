import type { Metadata } from 'next';
import { Nav } from '@/components/landing/Nav';
import { PrivacyLanguages, privacyMetadata } from './PrivacyDocument';
import { Footer } from '@/components/landing/Footer';
import { StaticPageBreadcrumb } from '@/components/seo/BreadcrumbListJsonLd';

const LAST_UPDATED = '2026-12-29';
const EFFECTIVE_DATE = '2026-12-29';

export const metadata: Metadata = privacyMetadata('en');

export default function PrivacyPage() {
  return (
    <>
      <Nav />
      <main id="main" className="blog-post-layout">
        <article className="blog-post">
          <header className="blog-post-header">
            <h1>Privacy</h1>
            <p className="blog-post-meta">
              <time dateTime={LAST_UPDATED}>
                Effective date: {EFFECTIVE_DATE} &middot; Last updated: {LAST_UPDATED}
              </time>
            </p>
          </header>

          <PrivacyLanguages locale="en" />

          <div className="prose">
            <h2>1. Who runs this site and voluntary provision</h2>
            <p>
              bernstein.run is the project site for Bernstein, an open-source
              governance layer for AI agents. It is run by Alex Chernysh, an
              individual in Haifa, Israel, who acts as the data controller.
              Contact for any privacy matter:{' '}
              <a href="mailto:forte@bernstein.run">forte@bernstein.run</a>.
            </p>
            <p>
              Sip Your Drink is an unincorporated studio name of Alex Chernysh,
              an individual operating in Haifa, Israel, and is not a registered
              company or limited-liability entity (notwithstanding the
              sipyourdrink.ltd domain and sipyourdrink-ltd GitHub organization
              handle).
            </p>
            <p>
              Notice under Section 11 of the Israeli Privacy Protection Law, 5741-1981 (as amended by Amendment 13): you have no legal obligation to provide personal data on bernstein.run. Sending a question to DeepWiki from /#ask when available, subscribing via /api/notify and starting the radio are optional. You can browse the documentation, blog and tools without sending a question or signing up. To get an answer, submit a question. To get newsletter emails, subscribe.
            </p>

            <h2>2. Cookies, fonts, and discovery routes</h2>
            <p>
              The code of this site sets no cookies and reads none. The
              analytics script is loaded from a separate service; this
              statement covers the site&rsquo;s own code, not cookies that
              external services may set. Page fonts are self-hosted on this
              domain, so loading a page makes no font requests to external
              font services.
            </p>
            <p>
              Public machine-readable discovery files and plain-markdown page
              routes (<code>/llms.txt</code>, <code>/llms-ctx.txt</code>,{' '}
              <code>/llms-full.txt</code>, <code>{'/.well-known/*'}</code> and{' '}
              <code>{'/*.md'}</code>) are read-only responses that set no
              cookies, store nothing in browsers, and load no browser analytics
              script.
            </p>

            <h2>3. Storage in your browser</h2>
            <p>
              The site&rsquo;s own code keeps these entries in your
              browser&rsquo;s local storage. They stay on your device; the site
              does not send them anywhere.
            </p>
            <ul>
              <li>
                <code data-storage-key>beta-notice:dismissed</code> is set to{' '}
                <code>1</code> when you close the beta notice on the home
                page, so the notice stays closed.
              </li>
              <li>
                <code data-storage-key>umami:disabled</code> and{' '}
                <code data-storage-key>umami.disabled</code> are only read by
                the site, never written. Set either entry to <code>true</code>{' '}
                or <code>1</code> yourself to turn browser analytics off, as
                described below.
              </li>
            </ul>
            <p>The site&rsquo;s own code uses no session storage.</p>

            <h2>4. Analytics (GDPR Art. 6(1)(f))</h2>
            <p>
              The site is configured to load Umami, an open-source analytics
              tool, from{' '}
              <a href="https://analytics.bernstein.run" rel="noopener">
                analytics.bernstein.run
              </a>
              {' '}when an analytics website ID is configured (processed under
              GDPR Article 6(1)(f) legitimate interest in privacy-preserving
              documentation and traffic measurement). Its script tag restricts
              browser collection to{' '}
              <code data-tracker-domain>bernstein.run</code>, enables{' '}
              <code data-tracker-setting>data-do-not-track</code>, and excludes
              URL fragments via{' '}
              <code data-tracker-setting>data-exclude-hash</code>. It is set up
              for page views and three custom browser events:
            </p>
            <ul>
              <li data-browser-event>
                <code>outbound-click</code>, for clicks on links to other
                sites. The event&rsquo;s only custom property is{' '}
                <code>destination</code>, a fixed category for known destinations (for example <code>github.com</code>), or <code>other</code>; the link&rsquo;s path, query and fragment are omitted.
              </li>
              <li data-browser-event>
                <code>install-snippet-copy</code>, when you press an install
                command copy button on the site. The event&rsquo;s only custom
                property is <code>method</code>, naming which command slot was
                copied (<code>pipx</code>, <code>brew</code>, <code>uv</code>,{' '}
                <code>docker</code> or <code>init</code>), never clipboard text.
              </li>
              <li data-browser-event>
                <code>ai-referral</code>, sent at most once on page load when
                the referring page host or inbound UTM source parameter matches
                a fixed allowlist of AI assistant services. The event&rsquo;s
                only custom property is <code>source</code>, set to one of{' '}
                <code>claude.ai</code>, <code>chatgpt.com</code>,{' '}
                <code>perplexity.ai</code>, <code>gemini.google.com</code>,{' '}
                <code>copilot.microsoft.com</code>, <code>meta.ai</code>,{' '}
                <code>grok.com</code>, <code>x.ai</code>, <code>kagi.com</code>
                , <code>phind.com</code>, <code>you.com</code>,{' '}
                <code>chat.mistral.ai</code>, <code>chat.deepseek.com</code> or{' '}
                <code>poe.com</code>, with no path, query text, cookie or
                browser storage.
              </li>
            </ul>

            <h2>5. Payload scrubbing, server analytics, and turning analytics off</h2>
            <p>
              Before the browser tracker sends a request, the site&rsquo;s hook
              removes all query parameters and fragments from page and referrer
              addresses. Page paths become fixed public route categories; unknown
              paths become /other and individual blog and question paths become
              /blog or /q. A small fixed set of known HTTPS referrers becomes fixed
              source addresses; other referrers are omitted. The hook drops a page
              view when its cleaned address matches the previous one. Some outbound
              project links append static UTM parameters naming the page section
              on bernstein.run, with no visitor identifier.
            </p>
            <p>
              Each browser request sent by the Umami tracker includes the
              configured website identifier, this site&rsquo;s host name, the
              cleaned page and referrer addresses, an empty document title, your
              browser language category (en, ru, hi, zh, he or other) and bounded
              screen dimensions, together with any custom
              event name and property listed above. Like any web request, the
              request also exposes your IP address and browser&rsquo;s user
              agent to that server. Umami event and session-related records
              older than 24 months are scheduled for deletion by a daily job.
              Retention of backup copies is not verified. Location lookup and
              session identification are not established by this site&rsquo;s
              published code.
            </p>
            <p>
              The docs assistant&rsquo;s site proxy does not send optional
              completion records or server-side <code>chat.message</code> analytics.
              This change does not delete previously collected records; their
              downstream retention is not established by the proxy code.
            </p>
            <p>
              Turning analytics off (GDPR Art. 21): The site&rsquo;s browser
              code and hook automatically drop every tracker request (page views
              and events) when your browser sends Global Privacy Control or Do
              Not Track, or when browser storage cannot be read. You can also
              open your browser&rsquo;s developer console on this site and run{' '}
              <code>localStorage.setItem(&apos;umami:disabled&apos;, &apos;true&apos;)</code>
              {' '}or{' '}
              <code>localStorage.setItem(&apos;umami.disabled&apos;, &apos;1&apos;)</code>
              . The site&rsquo;s browser hook then drops tracker requests,
              including page views, outbound clicks, install-copy events and
              AI-referral events. To turn browser analytics
              back on, run{' '}
              <code>localStorage.removeItem(&apos;umami:disabled&apos;)</code>
              {' '}and{' '}
              <code>localStorage.removeItem(&apos;umami.disabled&apos;)</code>.
              Opting out does not stop the browser from downloading the
              tracker script itself from <code>analytics.bernstein.run</code>,
              which that host sees like any file request. Blocking{' '}
              <code>analytics.bernstein.run</code> in your browser
              blocks browser requests to that host; it does not block
              requests made by the site&rsquo;s server.
            </p>

            <h2>6. The docs assistant, radio card, and client-side tools</h2>
            <p>
              When available, Ask DeepWiki lets you ask about the public Bernstein repository and read the answer here. Loading the page or typing does not contact the DeepWiki MCP service. The separate link to deepwiki.com opens that site without filling in a question.
            </p>
            <p>
              Your browser contacts Cognition AI, Inc. directly at <code>https://mcp.deepwiki.com/mcp</code> only when you submit the form. The question request includes the question you submit (up to 500 characters) and the public repository name sipyourdrink-ltd/bernstein. Cognition can see your IP address, the site origin and standard browser request details. The form omits chat history, the referring page address, cookies and login credentials.
            </p>
            <p>
              The form sends no question to /api/ask, adds no question to the page address or local storage, and records no question or answer in analytics. An old link with <code>?q=</code> can still send that text to the site hosting the page, but opening it does not submit the question to DeepWiki. Cancelling cannot recall data already sent.
            </p>
            <p>
              Use only public information. Leave out personal data, credentials and confidential material. Cognition may use submissions to improve or train models, and links to questions and answers may be public. We have not verified how long Cognition keeps this data. See <a href="https://cognition.com/legal/privacy-policy" rel="noreferrer">https://cognition.com/legal/privacy-policy</a> and <a href="https://cognition.com/legal/platform-terms-of-service" rel="noreferrer">https://cognition.com/legal/platform-terms-of-service</a>.
            </p>
            <p>
              The separate site API for software clients uses <code>/api/ask</code> and may use /api/ask/summarise to shorten conversations. Its handlers and answering service are outside this site’s published source code.
            </p>
            <p>
              The site&apos;s proxy forwards the question (trimmed to 500 characters), up to eight earlier messages (each capped at 2,000 characters), and the locale en to the answering service. The site proxy does not send an optional completion record. The proxy&apos;s separate full-text conversation log writer is disabled. Cache duration and record deletion periods are not established by this proxy code.
            </p>
            <p>
              For these API requests, the answering service forwards question text and conversation context to an AI provider selected by its routing settings. We have not verified the current provider’s identity, location, training practices or retention period. Keep personal and confidential information out of API requests.
            </p>
            <p>
              Until 19 September 2026 the docs assistant wrote the full text
              of questions and answers to a log on the server, together with
              the time, a session identifier, the country, the browser and
              operating system family (no version numbers) and a daily-salted
              hash of the IP address. A separate table, written on 5 September
              2026, holds the full text of questions sent to the assistant
              from May to July 2026, each with the time, the locale, a hash of
              the IP address and an embedding (a numerical representation of
              the text). Both were read on 29 November 2026 to analyse, in
              aggregate, what visitors asked about. They are held pending
              deletion and are not used for anything else.
            </p>
            <p>
              The blog&rsquo;s summary buttons send the article slug and
              summary mode to <code>/api/blog/summary</code>. They do not send
              a free-text question.
            </p>
            <p>
              The interactive calculators and linters on <code>/cost</code> and{' '}
              <code>/tools/agent-md-bench</code> run inside your browser; the
              spend figures you enter and the context files you paste or drop
              there are not sent to this site&rsquo;s server or to analytics.
            </p>
            <p>
              The optional MaestroRadioCard widget renders audio with
              preload=&ldquo;none&rdquo; and streams audio from patefona.com
              (also operated by Alex Chernysh) only when you press Play, while
              live track titles are proxied server-side via the site&rsquo;s
              radio-status endpoint after playback starts without forwarding
              visitor cookies or browser storage.
            </p>

            <h2>7. E-mail updates, server logs, and third parties</h2>
            <p>
              The newsletter form sends the e-mail address you enter to{' '}
              <code>/api/notify</code> on this site (GDPR Art. 6(1)(a) consent).
              When configured, that service adds the address to the newsletter
              list stored with Resend and sends a confirmation e-mail through
              Resend. The address is collected for the newsletter. You may
              withdraw consent at any time (GDPR Art. 7(3)): the unsubscribe
              link marks your contact as unsubscribed; it does not delete the
              stored address. To request full deletion, write to{' '}
              <a href="mailto:forte@bernstein.run">forte@bernstein.run</a>.
            </p>
            <p>
              A question included in a page address can reach servers when
              that address is requested. The web server&rsquo;s access-log
              fields and retention period are not specified by the site code.
            </p>
            <p>
              If your browser blocks something on this site under its content
              security policy, it may send a report to{' '}
              <code>/api/csp-report</code>. For each accepted report, the site
              logs only fixed categories for the policy directive, blocked
              resource, page, policy disposition and source. Same-site
              addresses are reduced to fixed route categories; other resource
              addresses are reduced to fixed kinds. The handler does not log
              raw addresses, query strings, fragments, line numbers or code
              samples. Your IP address is used in memory to limit how many
              reports are accepted; the handler does not add it as a separate
              log field.
            </p>
            <ul>
              <li>
                <strong>Cloudflare</strong> and <strong>Netcup</strong> are
                named in the site&rsquo;s service information as its CDN and
                hosting providers (transfers safeguarded under EU adequacy for
                Netcup EU and the EU-US Data Privacy Framework and Standard
                Contractual Clauses for Cloudflare). Cloudflare sits in front of
                every public request and may attach edge headers such as Network
                Error Logging; this repository&rsquo;s code does not load
                Cloudflare browser analytics or challenge widgets, and does not
                establish provider request logging or cookie behaviour.
              </li>
              <li>
                <strong>GitHub</strong>: when the site shows sponsor avatars,
                your browser loads those images from GitHub. Server-side
                star, release and contributor counts are fetched and cached by
                the server without forwarding visitor IP addresses.
              </li>
              <li>
                <strong>Resend</strong> (US, Standard Contractual Clauses)
                stores newsletter addresses and sends the confirmation e-mail.
                The newsletter uses that list.
              </li>
              <li>DeepWiki (Cognition AI, Inc.) receives direct browser requests as described in section 6. Data may be processed worldwide, including in the US, UK and EU. Cognition’s policy mentions Standard Contractual Clauses in some cases. We have not verified which transfer safeguard applies to this service.</li>
              <li>For separate <code>/api/ask</code> requests, the AI provider’s location, transfer safeguards and retention period remain unverified. Pressing Play on MaestroRadioCard streams directly from patefona.com (operated by Alex Chernysh on Netcup EU).</li>
            </ul>

            <h2>8. Your rights and policy changes</h2>
            <p>
              Under the GDPR (Articles 15&ndash;22 and Article 21) and the
              Israeli Privacy Protection Law, 5741-1981 (Sections 13&ndash;14,
              including the statutory right to inspect and correct personal data
              &mdash; זכות עיון ותיקון מידע), you may request access to,
              correction of, deletion of, restriction of, or a copy of data held
              about you, or object to legitimate-interest processing or withdraw
              newsletter consent.
            </p>
            <p>
              Email <a href="mailto:forte@bernstein.run">forte@bernstein.run</a> with your request and we will respond within 30 days. Give the approximate date and the page or service you used so we can check our records. Do not repeat sensitive details. For records held by DeepWiki, use the contact details in Cognition’s privacy policy. You also have the right to lodge a complaint with your local EU/EEA or UK data-protection supervisory authority, or in Israel with the Privacy Protection Authority (הרשות להגנת הפרטיות, gov.il).
            </p>
            <p>
              If this policy changes, the effective and &ldquo;Last
              updated&rdquo; dates at the top will move.
            </p>
          </div>
        </article>
      </main>
      <Footer />
      <StaticPageBreadcrumb name="Privacy" slug="/privacy" />
    </>
  );
}
