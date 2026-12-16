# WENYI · I Ching

WENYI is a Chinese and English I Ching website featuring 64 hexagrams, interactive casting, a 3D divination instrument, AI readings, and shareable hexagram cards. Deploy it as a standalone Node.js service or on Netlify with static hosting and Netlify Functions.

## Run locally with Node.js

Requires Node.js 24.10 or newer. From the project directory:

```sh
cp .env.example .env
# Add your DeepSeek key to .env
npm start
```

Open http://localhost:3000. No runtime npm dependencies or build step are required. Without a key, the page, 3D instrument, casting, and basic hexagram readings remain available; AI readings require `DEEPSEEK_API_KEY`. Do not open the HTML file directly with `file://`.

## Configure DeepSeek

Set these values in your local `.env` or as **server-side environment variables** on your host:

```dotenv
DEEPSEEK_API_KEY=your_server_side_key
DEEPSEEK_MODEL=deepseek-chat
DEEPSEEK_API_BASE=https://api.deepseek.com
```

Never put the key in `public/`, client-side variables, ESP32 firmware, or Git. Questions submitted for AI readings are sent to DeepSeek. This service does not store questions or readings in a database; third-party logging and data policies may still apply.

## Deploy to Netlify

Use this repository as the Netlify project directory. `netlify.toml` configures `public` as the publish directory and `netlify/functions` as the Functions directory. It routes `/api/reading` and `/share` to their corresponding functions. Leave the build command empty.

In Netlify, open Site configuration → Environment variables and set `DEEPSEEK_API_KEY` and `DEEPSEEK_MODEL=deepseek-chat`. `DEEPSEEK_API_BASE` is optional and defaults to `https://api.deepseek.com`. Redeploy after saving. See [NETLIFY.md](NETLIFY.md) for details.

Netlify Function instances do not share in-memory counters. Current rate limits are not a global quota across instances. Strict shared limits or device-level quotas require shared storage and device authentication.

## ESP32-C3 API direction

The current AI endpoint is same-origin `POST /api/reading`, used by the Web app. A future ESP32-C3 can reach the same Netlify backend over a phone's 2.4 GHz hotspot in Wi-Fi Station mode. The device must validate the HTTPS server certificate; the model key remains server-side. Before hardware release, define compact request/response fields and add device authentication and shared quotas. Device-specific credentials are not implemented yet.

## Tests

```sh
npm test
```

Tests use mocked model responses and do not consume DeepSeek credits. Verify real model requests, HTTPS, social previews, and mobile layouts in the target deployment environment.

## Sharing and licenses

The site can share hexagram links, open an X post composer, download PNG cards, and copy links. Shared content excludes the user's question and private AI reading. Social preview fetching and caching are controlled by each platform; see [SHARING.md](SHARING.md).

Licenses and attribution requirements for fonts, Three.js, and image assets are included with the project. The custom project code has no additional open-source license; use third-party assets under their respective terms.
