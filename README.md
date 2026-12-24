# Property search

Filter a sample housing catalogue and see how the selected criteria translate into a URL query.

**[Download the standalone demo](https://raw.githubusercontent.com/somin-s/property-search-demo/main/index.html)** · [TypeScript source](model.ts) · [Tests](model.test.mjs)

Save the linked file as `index.html` and open it in a browser. Alternatively, download the repository ZIP and open `index.html`. Everything runs locally using synthetic examples.

## Application source

[SearchContext.tsx](src/SearchContext.tsx)

Adapted from the React search provider with simplified listing types. The provider shares filters, loading state and results across components. Resetting clears the previous result set.

The React source is independent of the standalone HTML demo. Run **npm install** and **npm run test:react** for strict type checks and rendering tests.

## What to try

Choose Harbour and three bedrooms. Then limit the budget to under $500k. The empty result preserves your filters so you can relax one constraint.

## Engineering notes

The search parameter parser is adapted from the original TypeScript utility. A small local filter replaces the listing service. Price bands include their lower bound and exclude their upper bound so a home appears in exactly one band.

This is a selected, sanitised example from Eager-Tech’s Properties project. The public edition has a new standalone interface. It omits the private application, deployment history, assets and live service connections.

## Development

With Node.js 24 or later, run:

```sh
npm test
npm run build
```

Edit `model.ts` for the domain logic and `view.html` for the browser controls. The build embeds the model in `index.html`. No install or API key is required.
