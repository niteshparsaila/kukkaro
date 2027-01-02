import { policy } from './policy.mjs';

const pack = policy.delight;
export const delightTier = policy.tiers.find((t) => t.hours === pack.hours);
export const delightIndex = policy.tiers.indexOf(delightTier);

// A gas flame and an induction zone each support one pan. Older Phase 2 clients
// sent a single "burners" count, which is accepted as gas only.
export function heatSources(kitchen) {
  const gas = kitchen.gasBurners === undefined ? kitchen.burners : kitchen.gasBurners;
  const induction = kitchen.inductionZones === undefined ? 0 : kitchen.inductionZones;
  return {
    gas,
    induction,
    total: Number.isSafeInteger(gas) && Number.isSafeInteger(induction) ? gas + induction : NaN,
  };
}
export function validSources(kitchen) {
  const { gas, induction, total } = heatSources(kitchen);
  return (
    !(kitchen.gasBurners !== undefined && kitchen.burners !== undefined) &&
    [gas, induction, total].every((n) => Number.isSafeInteger(n) && n >= 0)
  );
}
export function delightMain(items, diet) {
  const mains = pack.mains[diet];
  if (
    !Array.isArray(mains) ||
    items.length !== pack.sides.length + 1 ||
    !pack.sides.every((id) => items.some((x) => x.id === id))
  )
    return null;
  return items.find((x) => mains.includes(x.id)) ?? null;
}

// One cook, two hot pans at most. Rice simmers during dough and salad prep.
// Roti uses the rice zone only after the pot leaves it. The final interval
// reserves time for serving and cleanup. Extra zones do not shrink these tasks.
export function delightPlan(items, diet) {
  const main = delightMain(items, diet);
  if (!main) return null;
  const [rice, roti, salad] = pack.sides.map((id) => items.find((x) => x.id === id));
  const { mainStart, riceStart, knead, finish } = pack.work;
  const riceEnd = mainStart + rice.minutes;
  const doughStart = mainStart + riceStart;
  const saladStart = doughStart + knead;
  const saladEnd = saladStart + salad.minutes;
  const rotiStart = Math.max(riceEnd, saladEnd);
  const rotiEnd = rotiStart + roti.minutes - knead;
  const finishStart = Math.max(main.minutes, rotiEnd);
  const minutes = finishStart + finish;
  const tasks = [
    { name: main.name, zone: 1, start: 0, end: main.minutes },
    { name: rice.name, zone: 2, start: mainStart, end: riceEnd },
    { name: 'Roti dough', start: doughStart, end: saladStart },
    { name: salad.name, start: saladStart, end: saladEnd },
    { name: 'Roll & cook roti', zone: 2, start: rotiStart, end: rotiEnd },
    { name: 'Serve & clean', start: finishStart, end: minutes },
  ];
  return {
    minutes,
    tasks,
    main: main.name,
    needsCooker: main.equipment.includes('pressure cooker'),
    zones: pack.zones,
  };
}

export function packRequirements(plan, kitchen) {
  const errors = [];
  if (heatSources(kitchen).total === 0)
    errors.push('Select the gas burners or electric induction zones you can use.');
  else if (heatSources(kitchen).total < plan.zones)
    errors.push(
      'The pack needs ' +
        plan.zones +
        ' cooking zones for the main and rice. Combine gas and induction or use a longer regular visit.',
    );
  if (plan.needsCooker && !kitchen.cooker)
    errors.push('For ' + plan.main + ' in one hour, confirm a pressure cooker or choose chicken.');
  return errors;
}
