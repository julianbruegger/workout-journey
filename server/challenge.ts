import type { Handler } from 'hono'
import { html } from 'hono/html'

const challenges = {
  past: {
    title: 'Race Your Past Self · Narvik or Bust',
    question: 'Two rail bikes. Both riders lifted 117 tonnes. Who gets closer to Narvik?',
    alt: 'Earlier in teal and Current in red line up on two Alpine viaducts.',
  },
  freight: {
    title: 'Race the freight train · Narvik or Bust',
    question: 'You lifted 42 tonnes. How far can you move a 400-tonne train? Guess before the rail bike takes off.',
    alt: 'A freight train and rail bike line up beneath snowy peaks. You lifted 42 tonnes. How far will a 400-tonne train roll?',
  },
  berta: {
    title: 'Beat Berta · Narvik or Bust',
    question: 'You lifted 42 tonnes. Can your 400-tonne train beat a hungry cow in a five-metre dash to lunch?',
    alt: 'Berta, a cow in an Alpine meadow, lines up beside a freight train. Who gets lunch first?',
  },
}

// Construct public pages once. No request data enters the preview.
export function challengePage(shell: string, configuredOrigin?: string, race: keyof typeof challenges = 'freight'): Handler {
  const url = configuredOrigin && URL.parse(configuredOrigin)
  const origin = url && url.protocol === 'https:' && url.origin === configuredOrigin ? url.origin : ''
  const {title, question, alt} = challenges[race]
  const preview = html`
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Narvik or Bust" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${question}" />
    <meta property="og:url" content="${origin}/${race}" />
    <meta property="og:image" content="${origin}/${race}-preview.jpg" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${alt}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${question}" />
    <meta name="twitter:image" content="${origin}/${race}-preview.jpg" />
    <meta name="twitter:image:alt" content="${alt}" />`
  // Browsers with scripting enabled skip both the fallback and its image.
  const fallback = html`<noscript><main class="race-intro">
    <img src="/${race}-preview.jpg" width="1200" height="630" alt="" />
    <h1>${title}</h1>
    <p>${question}</p>
    <p>Enable JavaScript to play. No account required.</p>
  </main></noscript>`
  const page = shell.replace('</head>', () => preview + '\n  </head>')
    .replace('<body>', () => '<body>\n    ' + fallback)
  return c => {
    c.header('Cache-Control', 'no-cache')
    return c.html(page)
  }
}
