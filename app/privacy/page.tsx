import type { Metadata } from 'next';
import { Nav } from '@/components/landing/Nav';
import { Footer } from '@/components/landing/Footer';
import { StaticPageBreadcrumb } from '@/components/seo/BreadcrumbListJsonLd';

const SITE_URL = 'https://bernstein.run';
const LAST_UPDATED = '2026-12-02';
const EFFECTIVE_DATE = '2026-12-02';

export const metadata: Metadata = {
  title: 'Privacy',
  description:
    'What bernstein.run records, what it keeps in your browser, how to turn browser analytics off, and your GDPR and Israeli Privacy Protection Law rights.',
  alternates: { canonical: `${SITE_URL}/privacy` },
  robots: { index: true, follow: true },
};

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
              Notice under Section 11 of the Israeli Privacy Protection Law,
              5741-1981 (as amended by Amendment 13): you have no legal
              obligation to provide personal data on bernstein.run. Submitting
              an email address to the newsletter form, sending a question to the
              documentation assistant, or starting the optional radio player is
              entirely voluntary; if you choose not to submit an email or
              question, all public documentation, blog posts, and client-side
              tools remain open to you, though you will not receive newsletter
              emails or assistant answers.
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
                <code>destination</code>, the bare host name of the site the
                link points to (for example <code>github.com</code>), without
                the link&rsquo;s path, query or fragment.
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
              strips any URL fragment and keeps only the{' '}
              <code>utm_source</code>, <code>utm_medium</code>,{' '}
              <code>utm_campaign</code>, <code>utm_content</code> and{' '}
              <code>utm_term</code> query parameters on the page and referrer
              addresses. Referrer values without an explicit HTTP or HTTPS
              scheme are cleared rather than resolved against this site, every
              other query parameter (including assistant questions, tokens and
              ad-click identifiers) is removed before sending, and the hook
              drops a page view when its cleaned address matches the previous
              one. Some outbound project links append static UTM parameters
              naming the page section on bernstein.run, with no visitor
              identifier.
            </p>
            <p>
              Each browser request sent by the Umami tracker includes the
              configured website identifier, this site&rsquo;s host name, the
              cleaned page and referrer addresses, the document title, your
              browser language and screen dimensions, together with any custom
              event name and property listed above. Like any web request, the
              request also exposes your IP address and browser&rsquo;s user
              agent to that server. Its storage, location lookup, session
              identification and deletion schedule are not defined by this
              site&rsquo;s published code; no retention period is confirmed
              here.
            </p>
            <p>
              The docs assistant&rsquo;s server proxy also has a separate
              analytics path, enabled when an analytics website ID is
              configured. After a completed answer it sends a{' '}
              <code>chat.message</code> event with the model, timing, question
              and answer lengths, token counts, language, message position,
              cache status, similarity score and whether the answer was
              declined. It forwards the IP address, user agent and browser
              language with that event, but no question or answer text.
              The browser opt-out below does not control this server request.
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
              AI-referral events. This does not stop the docs
              assistant&rsquo;s server analytics. To turn browser analytics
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
              When you ask the docs assistant a question, your browser sends
              the question to <code>/api/ask</code> on this site, together
              with up to the last eight messages of the current conversation
              (your earlier questions and the answers). The service that
              answers and the site&rsquo;s <code>/api/ask</code> handler are
              not part of this site&rsquo;s published source code.
            </p>
            <p>
              The site&rsquo;s proxy forwards the question (trimmed to 500
              characters), up to eight earlier messages (each capped at 2,000
              characters), and the locale <code>en</code> to the answering
              service. When completion logging is configured, it also sends
              the question, response identifier, model, timing, locale and
              whether the answer was declined to that service in a completion
              record. The proxy&rsquo;s separate full-text conversation log
              writer is disabled. Cache duration and record deletion periods are
              not established by this proxy code.
            </p>
            <p>
              To produce an answer, the answering service sends text to another
              company:
            </p>
            <ul>
              <li>
                Groq receives the question, the earlier messages and the
                documentation passages found for it, and runs the model that
                writes the answer. Groq&apos;s terms say that it does not use
                this text to train models. Groq may keep the text for up to 30
                days to fix failures or look into abuse, and longer if the law
                requires it.
              </li>
            </ul>
            <p>
              Groq handles the text under its own terms, which this site does
              not control. Do not put personal or confidential information into
              a question.
            </p>
            <p>
              Until 19 September 2026 the docs assistant wrote the full text
              of questions and answers to a log on the server, together with
              the time, a session identifier (an unsalted hash of the IP
              address, the full identification string of the browser and the
              date), the country, the browser and operating system by name
              only (no version numbers), a daily-salted hash of the IP
              address, the model, token counts and timing. A separate table,
              written on 5 September 2026, holds the full text of questions
              sent to the assistant from May to July 2026, each with the time,
              the locale, a hash of the IP address, the model, timing, whether
              the question was declined, a response identifier and an
              embedding (a numerical representation of the text). Both were
              read on
              29 November 2026 to analyse, in aggregate, what visitors asked
              about. They are not used for anything else. They will be deleted
              on 1 January 2027, and their copies in backups by 30 April 2027.
            </p>
            <p>
              Outside the dialog, a submitted question is written into the
              page address as <code>?q=</code>; text still being typed is not.
              Opening or reloading a link with that parameter automatically
              sends its question to the assistant. Those addresses can be
              shared or sent to the site when loaded, even though the browser
              analytics hook removes those parameters from its own requests.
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
              <code>/api/csp-report</code>. The site writes the policy
              directive, the blocked address, the page address, the policy
              disposition, the source file and line, and a code sample from
              accepted reports to its server log, limiting each field to
              300 characters. Your IP address is used in memory to limit how
              many reports are accepted; the handler does not add it as a
              separate log field.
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
              <li>
                The docs assistant&apos;s answering service sends questions and
                conversation history to Groq (US and other countries where Groq
                or its subprocessors operate; Standard Contractual Clauses
                under Groq&apos;s Data Processing Addendum), as described above.
                This list shows the configuration on the date at the top of
                this page. Pressing Play on MaestroRadioCard streams directly
                from patefona.com (operated by Alex Chernysh on Netcup EU).
              </li>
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
              Email{' '}
              <a href="mailto:forte@bernstein.run">forte@bernstein.run</a> with
              your request and we will respond within 30 days. Tell us the
              approximate date and what you asked or which page you opened, so
              we can look for the relevant records. You also have the right to
              lodge a complaint with your local EU/EEA or UK data-protection
              supervisory authority, or in Israel with the Privacy Protection
              Authority (הרשות להגנת הפרטיות, gov.il).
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
