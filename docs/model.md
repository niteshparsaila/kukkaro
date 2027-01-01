# MongoDB model and decisions

All models include created and updated timestamps and optimistic versioning. Times represent instants. Display times use Asia/Kolkata. The initial pricing currency is INR. Amounts in the product configuration are whole rupees. The future Razorpay integration must convert them to paise at the provider boundary.

| Documents | Relationship and purpose |
|---|---|
| User, Chef | Unique phone and roles on User. Optional one-to-one Chef profile with verification records, individual dish skills, location, availability and rating totals. Evidence references are private. |
| Dish, MenuTemplate | One canonical dish key supports aliases and several cuisines. Diet variants hold individual minutes, per-person ingredients, equipment, preparation and the fish-free kimchi flag. Templates reference a dish, variant and revision for a diet and occasion. |
| Booking, PolicyRevision | The visit stores customer, selected cook, menu snapshots, kitchen, prep acknowledgements, allergy notes, schedule, rupee quote, time extensions and status history. A rate revision references the approving admin. Configuration remains the only active price source in this prototype. |
| Offer, ScheduleHold | Time-bound chef offers and minute-level reservations model travel, cooking and extensions. Each booking can have one pending offer. |
| Challenge | Login, start and end use distinct purposes, with expiry and consumed-at fields. The prototype login code is only a UI fixture. |
| IngredientList, Message | One list per booking, with line-level attribution and arrangement status. Chat messages are indexed by booking and creation time. |
| Payment, Earning | Payment attempts are keyed for idempotency, with provider references and refund history. Per-booking chef earnings are separate from the gross quote. No card or bank details are collected. |
| Rating, Ticket | One rating per booking and author. A ticket can be linked to a booking and assigned to an administrator. |

## Boundaries for later phases

A unique chef-and-minute multikey index is declared on ScheduleHold to represent overlapping intervals. The future service must generate every UTC minute in the reserved half-open interval, including travel buffers. A matching transaction must acquire the hold, check the offer and update the booking together. Pending holds expire, accepted holds retain their occupied minutes. Recheck expiry in application code because database TTL cleanup is asynchronous. These constraints have not been tested under concurrent writes.

Quote validation, authorisation, identity checks and consent for time extensions belong on the server. Sample view switching does not confer any real permission. Never expose another customer's address, notes or message stream.

## Product details to settle

The initial mock uses Bengaluru as an example city. Availability by neighbourhood has not been established. Recipes need culinary review, including which rice-based mains are exempt and how several bread choices count. No fees, payout percentages, cancellation cutoffs, travel buffer formula or guaranteed arrival times have been assumed. The chef and sample estimates in the preview are fictional.

