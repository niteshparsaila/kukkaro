# MongoDB model and decisions

All models include created and updated timestamps and optimistic versioning. Times represent instants. Display times use Asia/Kolkata. The initial pricing currency is INR. Amounts in the product configuration are whole rupees. The future Razorpay integration must convert them to paise at the provider boundary.

| Documents | Relationship and purpose |
|---|---|
| User, Chef | Unique phone and roles on User. Optional one-to-one Chef profile with verification records, individual dish skills, location, availability and rating totals. Evidence references are private. |
| Dish, MenuTemplate | One canonical dish key supports aliases and several cuisines. Diet variants hold base and incremental batch minutes, per-person ingredients, appliances, utensils, advance preparation and the fish-free kimchi flag. The current suggestions use curated pairings in shared/suggestions.mjs. The template schema can later reference a dish, variant and revision by occasion. |
| Booking, PolicyRevision | The visit stores customer, selected cook, menu snapshots, kitchen, prep acknowledgements, allergy notes, schedule, rupee quote, time extensions and status history. A rate revision references the approving admin. Configuration remains the only active price source in this prototype. |
| Offer, ScheduleHold | Time-bound chef offers and minute-level reservations model travel, cooking and extensions. Each booking can have one pending offer. |
| Challenge | Login, start and end use distinct purposes, with expiry and consumed-at fields. The prototype login code is only a UI fixture. |
| IngredientList, Message | One list per booking, with line-level attribution and arrangement status. Chat messages are indexed by booking and creation time. |
| Payment, Earning | Payment attempts are keyed for idempotency, with provider references and refund history. Per-booking chef earnings are separate from the gross quote. No card or bank details are collected. |
| Rating, Ticket | One rating per booking and author. A ticket can be linked to a booking and assigned to an administrator. |

## Boundaries for later phases

A unique chef-and-minute multikey index is declared on ScheduleHold to represent overlapping intervals. The future service must generate every UTC minute in the reserved half-open interval, including travel buffers. A matching transaction must acquire the hold, check the offer and update the booking together. Pending holds expire, accepted holds retain their occupied minutes. Recheck expiry in application code because database TTL cleanup is asynchronous. These constraints have not been tested under concurrent writes.

Express validates the price, time and dish IDs during review. At booking creation, revalidate the visit on the server, map the selection to the stored variant revisions and capture the price snapshot. Persist gasBurners and inductionZones separately. The interface groups four or more into 4+. The optional pack field identifies the fixed Delight menu. Recheck the main, all three sides, group, cooktop capacity and pressure-cooker requirement using the same policy and timing plan before accepting a pack. Map the API kitchen field cooker to pressureCooker and use the dish ID and diet together for prep confirmations. Authorisation, identity checks and consent for time extensions belong on the server. Sample view switching does not confer any real permission. Never expose another customer's address, notes or message stream.

## Product details to settle

The initial mock uses Bengaluru as an example city. Availability by neighbourhood has not been established. Review portion sizes and the timing assumptions with cooks. Breads share a single count. Both biryanis and Rajma Chawal count as mains. Other rice exemptions are listed in shared/policy.mjs. No fees, payout percentages, cancellation cutoffs, travel buffer formula or guaranteed arrival times have been assumed. The chef and sample estimates in the preview are fictional.
