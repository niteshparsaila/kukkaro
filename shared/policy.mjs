// Single source of truth for initial tier/constraint data. Money is integer INR.
// Phase 1 renders this configuration. The pricing/eligibility engine belongs to Phase 2.
export const policy = {
  version: 1,
  currency: 'INR',
  timeZone: 'Asia/Kolkata',
  tiers: [
    { hours: 1, rupees: 299, people: 5, dishes: 4 },
    { hours: 2, rupees: 499, people: 8, dishes: 6 },
    { hours: 3, rupees: 699, people: 11, dishes: 8 },
    { hours: 4, rupees: 899, people: 14, dishes: 10 },
  ],
  smallParty: { throughPeople: 6, dishCap: 6 },
  dishWeights: { regular: 1, bread: 1, rice: 0, salad: 0, raita: 0, chutney: 0, papad: 0 },
  advancePrep: ['soak', 'ferment', 'long-marination'],
  extraTime: { minutes: 30, rupees: 100, customerApproval: true },
  offerSeconds: 60,
  ingredientsIncluded: false,
};
export const rupees = (value) => '₹' + value.toLocaleString('en-IN');
