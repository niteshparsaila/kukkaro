# Kukkaro

A mobile-first app for planning a meal and booking a home cook in India. The prototype uses Next.js, Express and MongoDB. Use sample information only.

**Phase 2 of 5** · Menus, pricing and kitchen equipment

This repository publishes the five development milestones of the Kukkaro prototype in order.

The customer planner now calculates a quote, checks whether a meal fits a visit and helps the customer prepare. The working features end at review. The later screens remain simulations. No booking, SMS, charge, alert or message is sent. Refreshing resets the sample session.

## Delight 1 hr pack

Pick any cuisine and occasion, then choose Veg or Non-veg on the Menu screen. Select **one** main. The pack includes steamed rice, roti and salad. It costs ₹299 for up to five guests. Adding the pack includes North Indian in the cuisine selection. Changing the main keeps the sides. To return to a flexible menu choose **Customise as a regular menu**.

| Preference | Choose one main |
|---|---|
| Veg | Paneer Butter Masala / Kadai Paneer / Palak Paneer / Shahi Paneer |
| Non-veg | Chicken Sukha / Mutton Sukha / Mutton Curry / Chicken Curry |

The gas stove and electric induction controls are independent. Each shows 0, 1, 2, 3 or 4+ working zones. Count induction zones only with compatible cookware. The pack planner assumes at least two simultaneous cooking zones, such as one gas burner plus one induction zone. Mutton needs a pressure cooker for the one-hour estimate. A single zone offers a longer regular visit at the standard rate. The review screen shows the same setup.

Expand **How it fits in an hour** to see the timeline. The rice cooks alongside the main while one cook prepares dough and salad. The second zone moves from rice to roti. The estimate includes five minutes for serving and cleanup. The exact fixed combinations use this schedule. Other menus keep conservative individual cooking times. The estimates of 53–60 minutes still need kitchen trials, especially for mutton and full groups of five. Customers supply ingredients.

## Review in a browser

Run `node preview.mjs` after installing the dependencies and open `Kukkaro.html` for a standalone review. The file includes the recipes, fonts, artwork and pricing rules. Its review screen shows an offline estimate. The Next.js version also checks the quote with Express.

- Pick North Indian, Birthday and Veg. Choose a suggested menu, remove an item and try searching the catalogue. The information button beside a dish shows per-person portions, tools and preparation instructions.
- With two people, Paneer Butter Masala and Garlic Naan take an estimated 60 minutes. Adding Papad raises the total to 64 minutes while the count stays at two. Accept the two-hour recommendation or remove Papad.
- Try six people and one hour to see the minimum duration change. With six people the dish cap stays at six for a four-hour visit.
- Select South Indian and Idli. Choose **Use demo number**, request the demo OTP, enter **1234**, then choose **Use sample**. For **Now**, confirm that the batter is ready. **Later** requires a future date and time in India. Leave equipment unchecked to preview warnings.
- Use **Preview booking** to explore the original screens for later phases. Chef and Admin are accessible from the footer or mobile menu. Changes there affect only the sample screens.

## Run the full app

Use Node.js 22.14 or newer and npm in the extracted kukkaro directory.

```sh
npm ci
npm test
npm run build
npm start
```

Open http://127.0.0.1:3000. Set PORT to change the port. For development, run `npm run dev`. The Express entry point serves Next.js and the API together. Run `node preview.mjs Kukkaro-Phase-2.html` to recreate the offline preview from this directory.

## Planning rules and assumptions

- **shared/policy.mjs** contains the tier prices, limits, batch sizes, counting groups, exemptions, extension rate and approval rules. Currency is whole INR. The estimate covers the visit. The customer supplies the ingredients.
- **shared/catalogue.mjs** and **shared/recipes.mjs** define 90 dishes with 112 variants. Momo and Dum Aloo each have two cuisine tags and a searchable alias. Every cuisine includes the eight common items. Non-veg menus may include veg dishes. Vegetarian kimchi recipes specify fish-free kimchi.
- **shared/suggestions.mjs** contains 60 lead pairings for five cuisines, two preferences and six occasions. The planner presents three editable options, adding accompaniments only as space permits. When several cuisines are selected, it cycles through them in selection order. Individual dishes from any selected cuisine can be combined.
- **shared/planner.mjs** totals regular menu items sequentially. The fixed pack uses **shared/delight.mjs** for its two-zone schedule. A base estimate serves one to five people. Each further group of up to three adds the recipe’s batch increment. The regular estimates assume one cook. Prep before arrival is separate. Portions, equipment and timing are estimates for kitchen validation, including the time needed for setup and cleanup.
- Breads share one count. Dishes classified as rice, including fried rice and Bisi Bele Bath, are exempt alongside salad, raita, chutney and papad. Biryani, Hyderabadi Biryani and Rajma Chawal count as mains. All selections take time. The planner suggests the cheapest fitting duration and waits for the customer to switch.
- Now requires a separate confirmation for each recipe with advance prep. Later uses IST and warns about short lead times. Missing cooking zones, pressure cooker, mixer or oven generate dish-specific warnings. The pack enforces its heat and pressure-cooker requirements. No charge for extra time is included in a quote.

## Express and MongoDB

`GET /api/health` reports phase, database connection and current catalogue source. `GET /api/preview` returns the policy, recipes, services, cuisines and occasions. No database or keys are required for the bundled menu.

`POST /api/quote` accepts JSON. A menu estimate omits both kitchen and slot. Supply both to check visit readiness. The review request contains no customer phone, address, allergy notes or payment details. The server looks up variant IDs and computes prices and times independently.

```json
{
  "cuisines": ["South Indian"],
  "occasion": "Weekend Vibes",
  "diet": "Veg",
  "people": 2,
  "hours": 1,
  "ids": ["idli.veg", "chutney.veg"],
  "slot": {"when": "Now", "prepared": ["idli.veg"]},
  "kitchen": {"gasBurners": 2, "inductionZones": 0, "oven": false, "mixer": true, "cooker": false}
}
```

For a pack quote, include `"pack": "delight"`, a one-hour tier, North Indian in cuisines, one eligible main for the selected diet and all three side IDs. For example, `["chicken-curry.nonveg", "steamed-rice.veg", "roti.veg", "salad.veg"]`. Menu-only estimates assume the required equipment. Visit quotes recheck the actual equipment, guest count, full dish list and timing on the server. A request using the old burners field is interpreted as gas only.

For a later slot, set `when` to `Later` and include `date` in YYYY-MM-DD and `time` in HH:mm. The API returns 200 for a valid quote, 400 for invalid inputs, 413 for oversized requests and 422 for an infeasible menu or visit. Errors, warnings, total minutes, counted dishes and the minimum tier explain the result. A blocked visit has no payable price.

### Optional database setup

Set MONGODB_URI to a development MongoDB database. Run `npm run seed:menu` to validate recipes, create the unique key index and insert missing dishes. Repeating the import preserves existing documents and timestamps. The import reports differences without overwriting local edits. Restart the server after seeding.

At startup, the server reads the published snapshot from MongoDB if it matches the client release. An absent or differing set uses the bundled menu and reports this in health. The server does not write bookings or seed automatically.

`npm test` runs 23 offline unit and schema checks, including 14,136 combinations of preference, occasion, cuisine subset, duration and allowed headcount. For the separate persistence test, point KUKKARO_TEST_URI to an empty disposable database with a name ending in `_test` and run `npm run test:mongo`. This test writes recipe fixtures and alters one fixture to check that import preserves edits. It leaves the test database in place.

## Project milestones

Phase 3 covers booking, matching, offers and travel buffers. Phase 4 covers Socket.IO chat and the shared ingredient list. Phase 5 covers Razorpay test payments, cash settlement, reviews and admin workflows. Chef profiles, availability, cancellation terms and visit statuses remain illustrative. See docs/model.md for the data relationships and docs/art.md for asset credits.
