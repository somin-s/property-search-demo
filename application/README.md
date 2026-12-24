# Property search and suburb insights

Explore 27 sample listings, compare suburbs and follow a property through search, offer and deal management. The Next.js application includes a streaming chat route, mapping components and a seller dashboard.

**[Browse the full application](src)**

### Code walkthrough

[Search implementation](src/lib/data/listings.ts) · [Streaming chat](src/app/api/chat/route.ts) · [Suburb maps](src/components/suburb) · [Insights](src/components/insights)

### Run the application

Use Node.js 24 and pnpm 10. From this directory run:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Run `pnpm build` for a production build.

Start at /search or /insights. The chat cache starts empty. Streaming chat needs OPENAI_API_KEY. Other AI tools can use a local Ollama service. Maps require a restricted NEXT_PUBLIC_MAPBOX_TOKEN. Voice features require Deepgram and ElevenLabs credentials.

### Public edition

This source comes from Eager-Tech’s Properties project. The property fixtures have replacement addresses, agent identities and contact details. The chat response cache was cleared. Maps and zone data are illustrative. The Cloudflare configuration is an inactive example. Client media, private settings, historical commits and internal documents are excluded. System fonts and neutral graphics replace original brand assets. The app is intended for local evaluation.

