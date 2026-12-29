import { globSync } from 'node:fs'
import type { Handler } from 'hono'
import { html } from 'hono/html'

function publicNotice(value?: string) {
  const url = value && URL.parse(value)
  return url && url.protocol === 'https:' && !url.username && !url.password ? url.href : null
}

// Use the same locally bundled fonts as the journey when a Vite build is available.
function font(prefix: string, family: string, weight: string) {
  const files = globSync(prefix + '-*.woff2', { cwd: 'dist/assets' })
  const file = files.find(name => /^[\w-]+\.woff2$/.test(name))
  return file ? html`@font-face{font-family:${family};font-weight:${weight};font-display:swap;src:url(/assets/${file}) format('woff2')}` : ''
}

export function privacyPage(env: NodeJS.ProcessEnv, hevyEnabled: boolean): Handler {
  const notice = publicNotice(env.PRIVACY_NOTICE_URL)
  const page = html`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#153f34">
  <title>Privacy &amp; data · Narvik or Bust</title>
  <style>
    ${font('barlow-condensed-latin-800-normal','Barlow','800')}
    ${font('dm-sans-latin-wght-normal','DM','100 900')}
    :root{--ink:#153f34;--paper:#fbf7ec;--red:#ab311b;--line:#d4d4be}
    body{margin:0;background:var(--paper);color:var(--ink);font:1rem/1.6 DM,sans-serif}
    a{color:var(--red);font-weight:700;text-underline-offset:.22em}
    a:hover{color:var(--ink)}
    a:focus-visible{outline:3px solid #29709c;outline-offset:4px}
    header,.lead,article,footer{width:min(90%,63rem);margin:auto}
    header,footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:18px 0}
    header{border-bottom:1px solid var(--line)}
    header a{display:flex;align-items:center;min-height:44px}
    .brand,h1,h2{font:800 2rem/1 Barlow,sans-serif;text-transform:uppercase}
    .brand{gap:10px;color:var(--ink);text-decoration:none;font-size:clamp(1.3rem,4vw,1.85rem);transform:skew(-7deg)}
    .brand i{color:var(--red);font-size:.8em}
    h1{margin:0 0 .24em;font-size:clamp(2.8rem,8vw,5.8rem);letter-spacing:-.02em}
    .lead{padding:clamp(2rem,5vw,3.75rem) 0 2rem}
    .lead p{max-width:47ch;font-size:clamp(1.06rem,2vw,1.3rem);margin:0}
    .route{background:var(--ink);color:var(--paper);padding:12px 5%}
    nav{display:flex;flex-wrap:wrap;gap:0 1.6rem;margin:auto;max-width:63rem}
    nav a{display:flex;align-items:center;min-height:44px;color:inherit;text-decoration:none}
    nav a:before{content:'';width:.5rem;height:.5rem;border-radius:50%;background:#ffc453;margin-right:.55rem}
    nav a:hover,nav a:focus-visible{color:#ffc453;text-decoration:underline;outline-color:currentColor}
    section{scroll-margin-top:1.25rem;padding:clamp(1.6rem,4vw,2.8rem) 0;border-bottom:1px solid var(--line)}
    h2{margin:0 0 1rem;text-wrap:balance}
    section div{max-width:64ch;overflow-wrap:anywhere}
    p{margin:0 0 .9rem}
    p:last-child,dl{margin:0}
    dt{font-weight:750}
    dd{margin:0 0 .85rem}
    footer{padding-block:1.5rem 3rem}
    @media(min-width:48rem){
      section{display:grid;grid-template-columns:1fr 2fr;gap:clamp(2rem,5vw,4rem)}
      section div{font-size:1.0625rem}
    }
    @media(max-width:26rem){header{padding:8px 0;gap:0 10px}header>a:last-child{font-size:.88rem}nav{font-size:.92rem;gap:0 1rem}}
    @media print{.route,header>a:last-child,footer{display:none}body{background:white}section{break-inside:avoid}}
  </style>
</head>
<body id="top">
  <header>
    <a class="brand" href="/">
      <svg aria-hidden="true" width="42" height="35" viewBox="0 0 52 42">
        <circle cx="35" cy="13" r="12" fill="#df4629"/>
        <path fill="currentColor" d="M0 34 20 3l12 19 5-7 15 19H38L20 9 6 34ZM9 34l11-19 4 7-7 12Zm12 0 5-9 7 9Zm-21 3h52v3H0z"/>
      </svg>
      <span>Narvik <i>or</i> Bust</span>
    </a>
    <a href="/">Back to journey</a>
  </header>
  <main>
    <div class="lead">
      <h1>Privacy &amp; data</h1>
      <p>The demo stays in your browser. ${hevyEnabled
        ? 'If you connect Hevy, this server saves workout summaries so you can continue your trip on another device.'
        : 'Hevy sign-in is currently off on this site. You can play without an account.'}</p>
    </div>
  <div class="route">
    <nav aria-label="On this page">
      <a href="#demo">Demo</a><a href="#measurements">Measurements</a>
      <a href="#hevy">Hevy</a><a href="#delete">Delete data</a>
      <a href="#sharing">Sharing</a><a href="#operator">Site operator</a>
    </nav>
  </div>
  <article aria-label="How the app handles your data">
    <section id="demo">
      <h2>Demo on this device</h2>
      <div>
        <p>Your browser saves demo workouts, including any custom entries, along with your vehicle, route choices and simulated time in local storage. The app uses these details to resume the demo. They stay separate from Hevy.</p>
        <p>Anyone using this browser profile can see the saved demo. Use <strong>Restart demo</strong> and confirm <strong>Restart</strong> to reset it, or clear this site’s browser data.</p>
        <p><a href="/soc">Breach Press</a> calculates station repair credits from the current workout history. Your browser saves fictional repair IDs, sample entries and a separate shift clock. The clock stores the last game day, demo day, training source, days without training and standby call numbers and counts. It stores no workout details or account ID. Anyone using this browser profile shares that progress. Sign-out, disconnect and restarting the demo leave it in place. Choose <strong>Reset Breach Press</strong> and confirm <strong>Reset progress</strong> to clear progress and start a new shift clock.</p>
        <p>Night watch stores a separate game in this browser for the demo and each linked profile. It remembers your mode, credit amounts and days, game progress and matching codes for the save and workouts. These codes link repeat visits without saving Hevy IDs, exercise details or weights. Someone with browser access could infer workout days. Sign-out and disconnect leave these saves here. In Night watch, open <strong>Shift log</strong> and choose <strong>Erase Night watch saves</strong> → <strong>Confirm erase</strong> to remove them all from this browser.</p>
      </div>
    </section>
    <section id="measurements">
      <h2>Body measurements</h2>
      <div>
        <p>Stats → Measurements saves dates, weight, body fat and tape measurements in this site’s local storage. The browser reads your entries and CSV files locally. It can compare your readings with imported workout totals. This app never sends measurements to Hevy or the server and never puts them on postcards.</p>
        <p>The log is shared by everyone using this browser profile on this site. Restarting the demo, signing out and erasing a linked account leave it in place. In Measurements, delete a date or choose <strong>Delete all measurements</strong> and confirm. Clearing this site’s browser data also removes the log. Exported CSV files stay wherever you saved them.</p>
      </div>
    </section>
    <section id="hevy">
      <h2>Connecting Hevy</h2>
      <div>
        <p>Hevy handles sign-in. When you connect, the site operator’s server receives your Hevy account ID and connection tokens. It also receives your username and, if available, a link to your profile picture. The app discards both and never downloads the picture.</p>
        <p>The app uses two read-only permissions. It reads your workouts, recent edits and deletions, and total workout count (<code>read-workout</code>) and exercise templates (<code>read-exercise</code>) to check imports and calculate distance, climbing power and training stats. It never changes your Hevy workouts.</p>
        <p>Those permissions also cover exercise history and pinned notes. The app never requests those separately. It discards notes included in workout data.</p>
        <p>The server stores your account ID, encrypted tokens, sessions, vehicle and route choices. Each workout summary includes its ID, time, leg and other lifting volume, working sets by muscle and counts of included and excluded sets. Your browser keeps the summaries in memory while you visit.</p>
        <p>While connected, your history syncs automatically, including after a new workout notification. You can also use <strong>Sync now</strong>. To resume imports and avoid duplicate updates, the server keeps sync progress, a temporary fingerprint of exercise classifications and recent workout changes and delivery records.</p>
        <p>A temporary cookie checks that you started sign-in and expires within 10 minutes. A session cookie keeps you signed in for up to 30 days.</p>
      </div>
    </section>
    <section id="delete">
      <h2>Sign out or delete data</h2>
      <div>
        <p><strong>Sign out</strong> ends this browser session. Your account remains connected and syncing continues. Clearing your browser data also leaves the server copy in place.</p>
        <p>To delete your linked journey, sign in, open <strong>My Hevy</strong>, choose <strong>Disconnect &amp; erase</strong>, then <strong>Confirm &amp; erase</strong>. This removes the account, all its sessions, summaries, choices and sync records from the active database. Your original workouts stay in Hevy.</p>
        <p>To revoke access at Hevy, also remove Narvik or Bust under <strong>Apps and AI plugins</strong> in your Hevy profile settings. This stops access at Hevy immediately. The app may detect the change on a later sync.</p>
        <p>If you cannot sign in to erase your data, check the <a href="#operator">site operator’s contact details</a>. Existing backups may retain copies until they expire.</p>
      </div>
    </section>
    <section id="sharing">
      <h2>Sharing &amp; service providers</h2>
      <div>
        <p>Freight race and Beat Berta links open sample workouts. Your record against Berta stays out of the invitation. If you share a score after three sample questions, the link includes your total out of three. No invitation includes your answers, account details or training data.</p>
        <p>The rest day pass is the same picture for everyone. Opening it loads the image from this site. Saving or sharing it includes no workout details, dates or account information.</p>
        <p>The browser creates postcards on your device. The PNG shows your vehicle, station, route distance and a joke. It omits account details, workout dates and lifting totals. You choose where to save or share it. Deleting your journey leaves exported copies wherever you sent them.</p>
        <p>The site operator runs the app server. If the site uses Cloudflare as a proxy, browser requests and server responses pass through Cloudflare, including workout summaries when you connect. This page loads no analytics or third-party resources.</p>
      </div>
    </section>
    <section id="operator">
      <h2>Site operator</h2>
      <div>
        <dl>
          <dt>Operator</dt><dd>${env.PRIVACY_OPERATOR?.trim() || 'Not listed on this site.'}</dd>
          <dt>Privacy contact</dt><dd>${env.PRIVACY_CONTACT?.trim() || 'No contact details published here.'}</dd>
          <dt>Backup retention</dt><dd>${env.PRIVACY_BACKUP_RETENTION?.trim() || 'No retention period published here.'}</dd>
        </dl>
        ${notice ? html`<a href="${notice}" rel="noreferrer">Read the operator’s privacy notice</a>` : ''}
      </div>
    </section>
  </article>
  </main>
  <footer><a href="/">Back to journey</a><a href="#top">Back to top ↑</a></footer>
</body>
</html>`
  return c => {
    c.header('Cache-Control','no-store')
    c.header('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
    c.header('Referrer-Policy','no-referrer')
    return c.html(page)
  }
}
