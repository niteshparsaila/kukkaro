# Kukkaro

A mobile-first app for planning a meal and booking a home cook in India. The prototype uses Next.js, Express and MongoDB. Use sample information only.

**Phase 1 of 5** · Screens and data models

This repository publishes the five development milestones of the Kukkaro prototype in order.

Phase 1 is a mobile-first, interactive design review with MongoDB schemas. All activity on these screens is simulated inside the current page. Refreshing resets the preview. It never requests a real OTP, creates a paid order or sends a message, support ticket or emergency alert.

## Review the prototype

Run `node preview.mjs` after installing the dependencies and open `Kukkaro.html` for a standalone review, or start the app below. No credentials, API keys or database are required.

1. Choose one or more cuisines. All cuisines is a shortcut for the five choices. Check the pricing link, then continue.
2. Pick an occasion, food preference, headcount and duration. Browse the draft catalogue and select dishes. The expandable sample demonstrates how to add and change a preset.
3. Choose **Use demo number** and enter **1234**. Choose **Use sample** for the address, select Now or Later and try the kitchen preferences. Avoid entering real personal details.
4. Review the visit, choose a mock payment method and select **Preview booking**. Explore the chat, checklist and alternate-slot example. Select Cooking for an extra-time request and Finished for a review.
5. Use the footer role switcher or the mobile header menu to open Chef and Admin. The examples for each role are independent. No live permissions or account data are involved.

## Run locally

Use Node.js 22.14 or later and npm. From the extracted project directory run the following commands.

```sh
npm ci
npm test
npm run build
npm start
```

Open http://127.0.0.1:3000. For development use `npm run dev` instead of the build and start commands. Set PORT to use a different port. Run `node preview.mjs` to rebuild a self-contained Kukkaro.html file.

## Architecture

- Next.js App Router renders the interface in app/ and components/. Local React state powers all interactions. Visual assets and fonts are local.
- Node.js and Express serve the app and two read-only routes. GET /api/health reports preview and connection status. GET /api/preview serialises the same shared draft data as the UI.
- Mongoose schemas live in server/models.mjs. An optional MONGODB_URI environment variable enables connection to a test MongoDB when starting the Express server. No data is seeded or written, and index creation is disabled. No database was used during Phase 1 testing.
- shared/policy.mjs contains the requested rates and limits in one place. The UI shows the chosen rate. The tests check config values, dataset integrity, schema validation and index declarations.
- shared/catalogue.mjs includes 86 canonical draft dishes, 108 initial diet variants and the eight common items. The variant list and rice group classifications are provisional. The catalogue is a selection prototype, not a recipe database.
- docs/model.md explains the document relationships and the remaining work. docs/art.md records asset provenance.

## Project milestones

The app stops at Phase 1. Phase 2 would complete recipes, define 2-3 editable menus for each diet and occasion, validate group and dish limits, calculate duration, check advance prep and kitchen equipment, and explain blocked choices. Group and time limits are displayed only in this preview.

Phase 3 adds booking and matching. Phase 4 adds Socket.IO chat and scaled ingredient collaboration. Phase 5 adds Razorpay test checkout, cash settlement, reviews and protected admin workflows. Real verification, support escalation and cancellation terms must be established before any live service.
