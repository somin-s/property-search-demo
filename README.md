# Property search and suburb insights

Explore 27 sample listings, compare suburbs and follow a property through search, offer and deal management. The Next.js application includes a streaming chat route, mapping components and a seller dashboard.

**[Browse the full application](application/src)** · [Setup and configuration](application/README.md) · [Standalone demo](#standalone-demo)

### Code walkthrough

[Search implementation](application/src/lib/data/listings.ts) · [Streaming chat](application/src/app/api/chat/route.ts) · [Suburb maps](application/src/components/suburb) · [Insights](application/src/components/insights)

### Run the application

Use Node.js 24 and pnpm 10. From the repository root run:

```sh
cd application
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Run `pnpm build` for a production build.

Start at /search or /insights. The chat cache starts empty. Streaming chat needs OPENAI_API_KEY. Other AI tools can use a local Ollama service. Maps require a restricted NEXT_PUBLIC_MAPBOX_TOKEN. Voice features require Deepgram and ElevenLabs credentials.

### Public edition

This source comes from Eager-Tech’s Properties project. The property fixtures have replacement addresses, agent identities and contact details. The chat response cache was cleared. Maps and zone data are illustrative. The Cloudflare configuration is an inactive example. Client media, private settings, historical commits and internal documents are excluded. System fonts and neutral graphics replace original brand assets. The app is intended for local evaluation.

## Standalone demo


Filter a sample housing catalogue and see how the selected criteria translate into a URL query.

**[Download the standalone demo](https://raw.githubusercontent.com/somin-s/property-search-demo/main/index.html)** · [TypeScript source](model.ts) · [Tests](model.test.mjs)

Save the linked file as `index.html` and open it in a browser. Alternatively, download the repository ZIP and open `index.html`. Everything runs locally using synthetic examples.

## Standalone sample source

[SearchContext.tsx](src/SearchContext.tsx)

Adapted from the React search provider with simplified listing types. The provider shares filters, loading state and results across components. Resetting clears the previous result set.

The React source is independent of the standalone HTML demo. Run **npm install** and **npm run test:react** for strict type checks and rendering tests.

## What to try

Choose Harbour and three bedrooms. Then limit the budget to under $500k. The empty result preserves your filters so you can relax one constraint.

## Engineering notes

The search parameter parser is adapted from the original TypeScript utility. A small local filter replaces the listing service. Price bands include their lower bound and exclude their upper bound so a home appears in exactly one band.

This standalone demo is a selected, sanitised example from Eager-Tech’s Properties project. The public edition has a new standalone interface. It omits the private application, deployment history, assets and live service connections.

## Standalone sample development

With Node.js 24 or later, run:

```sh
npm test
npm run build
```

Edit `model.ts` for the domain logic and `view.html` for the browser controls. The build embeds the model in `index.html`. No install or API key is required.
