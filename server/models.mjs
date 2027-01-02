import mongoose from 'mongoose';
import { cuisines, occasions, equipment } from '../shared/catalogue.mjs';
import { policy } from '../shared/policy.mjs';
const { Schema } = mongoose;
const choice = (values) => ({ type: String, required: true, enum: values });
const ref = (model, required = true) => ({ type: Schema.Types.ObjectId, ref: model, required });
const integer = (min = 0) => ({ type: Number, min, validate: Number.isInteger, required: true });
const required = { type: String, required: true, trim: true };
const embedded = (fields) => new Schema(fields, { _id: false });
const many = (values) => ({
  type: [{ type: String, enum: values }],
  validate: (list) => list.length > 0 && new Set(list).size === list.length,
});
const make = (name, fields, configure) => {
  const schema = new Schema(fields, {
    timestamps: true,
    optimisticConcurrency: true,
    autoCreate: false,
    autoIndex: false,
    strict: 'throw',
  });
  configure?.(schema);
  return mongoose.models[name] || mongoose.model(name, schema);
};
const point = embedded({
  type: { type: String, enum: ['Point'], default: 'Point' },
  coordinates: {
    type: [Number],
    validate: (coords) =>
      coords.length === 2 && Math.abs(coords[0]) <= 180 && Math.abs(coords[1]) <= 90,
  },
});
const address = embedded({
  label: String,
  line: required,
  city: required,
  pincode: { ...required, match: /^[1-9]\d{5}$/ },
  point,
});
const windowFields = {
  start: { type: Date, required: true },
  end: {
    type: Date,
    required: true,
    validate: function (value) {
      return value > this.start;
    },
  },
};
const kitchen = embedded({
  gasBurners: integer(),
  inductionZones: integer(),
  oven: Boolean,
  pressureCooker: Boolean,
  mixer: Boolean,
});
const amount = embedded({
  name: required,
  quantity: { type: Number, min: Number.MIN_VALUE, required: true },
  unit: required,
  notes: String,
});
const prep = embedded({
  kind: choice(policy.advancePrep),
  minutes: integer(1),
  instructions: required,
});
const diet = ['veg', 'nonveg'];
const variant = embedded({
  diet: choice(diet),
  minutes: { type: Number, min: 1, validate: Number.isInteger },
  batchMinutes: integer(),
  utensils: [String],
  ingredients: [amount],
  equipment: [{ type: String, enum: equipment }],
  prep: [prep],
  fishFreeKimchi: Boolean,
});
const item = embedded({
  dish: ref('Dish'),
  diet: choice(diet),
  version: integer(),
  name: required,
});
const verification = embedded({
  status: choice(['pending', 'approved', 'rejected']),
  evidenceRef: { type: String, select: false },
  reviewedBy: ref('User', false),
  reviewedAt: Date,
});
const hidden = { type: String, select: false };
export const User = make('User', {
  name: String,
  phone: { ...required, match: /^\+91[6-9]\d{9}$/, unique: true, select: false },
  roles: many(['customer', 'chef', 'admin']),
  addresses: { type: [address], select: false },
  suspended: Boolean,
});
export const Chef = make(
  'Chef',
  {
    user: { ...ref('User'), unique: true },
    cuisines: many(cuisines),
    skills: [ref('Dish')],
    about: String,
    workArea: point,
    available: [embedded(windowFields)],
    unavailable: [embedded(windowFields)],
    identity: verification,
    background: verification,
    approval: verification,
    hygieneTrainingAt: Date,
    ratingSum: integer(),
    ratingCount: integer(),
    active: { type: Boolean, default: false },
  },
  (s) => s.index({ workArea: '2dsphere' }),
);
export const Dish = make(
  'Dish',
  {
    key: { ...required, unique: true },
    name: required,
    aliases: [String],
    cuisines: many(cuisines),
    common: Boolean,
    group: choice(Object.keys(policy.dishWeights)),
    status: choice(['draft', 'published', 'retired']),
    variants: {
      type: [variant],
      validate: (list) => list.length > 0 && new Set(list.map((x) => x.diet)).size === list.length,
    },
  },
  (s) =>
    s.pre('validate', function () {
      for (const v of this.variants) {
        if (
          this.status === 'published' &&
          (!v.minutes || !v.ingredients.length || v.prep.some((p) => !p.minutes || !p.instructions))
        )
          this.invalidate(
            'variants',
            'Publish only complete recipes with time, ingredients per person and prep instructions.',
          );
        if (
          v.diet === 'veg' &&
          (/kimchi/i.test(this.name) || v.ingredients.some((i) => /kimchi/i.test(i.name))) &&
          (!v.fishFreeKimchi ||
            v.ingredients.some((i) => /kimchi/i.test(i.name) && !/fish-free/i.test(i.name)))
        )
          this.invalidate('variants', 'Vegetarian kimchi must be fish-free.');
      }
    }),
);
export const MenuTemplate = make('MenuTemplate', {
  name: required,
  occasion: choice(occasions),
  diet: choice(diet),
  cuisines: many(cuisines),
  items: [item],
  active: Boolean,
});
const quote = embedded({
  policyVersion: integer(1),
  hours: integer(1),
  baseINR: integer(),
  extraINR: integer(),
  totalINR: integer(),
  currency: { type: String, default: policy.currency },
});
export const Booking = make(
  'Booking',
  {
    customer: ref('User'),
    chef: ref('Chef', false),
    status: choice([
      'draft',
      'pending-payment',
      'matching',
      'offered',
      'assigned',
      'en-route',
      'arrived',
      'cooking',
      'completed',
      'unmatched',
      'cancelled',
    ]),
    cuisines: many(cuisines),
    occasion: choice(occasions),
    diet: choice(diet),
    people: { ...integer(policy.minPeople), max: Math.max(...policy.tiers.map((t) => t.people)) },
    menu: [item],
    pack: { type: String, enum: [policy.delight.id] },
    kitchen,
    address: { type: address, select: false },
    schedule: choice(['now', 'later']),
    startAt: Date,
    endAt: Date,
    timeZone: { type: String, default: policy.timeZone },
    allergyNotes: hidden,
    spice: String,
    prepConfirmed: [embedded({ dish: ref('Dish'), diet: choice(diet), at: Date })],
    quote,
    hygieneChecks: [embedded({ name: required, checkedAt: Date })],
    startedAt: Date,
    finishedAt: Date,
    extensions: [
      embedded({
        requestedAt: Date,
        minutes: integer(1),
        chargeINR: integer(),
        decision: choice(['pending', 'approved', 'declined']),
        decidedAt: Date,
      }),
    ],
    policyAcceptedAt: Date,
    policyRevision: String,
    cancellation: embedded({ by: ref('User'), at: Date, reason: String, refundINR: integer() }),
    history: [embedded({ status: required, at: Date, actor: ref('User', false) })],
  },
  (s) => {
    s.index({ customer: 1, createdAt: -1 });
    s.index({ chef: 1, startAt: 1 });
  },
);
export const Offer = make(
  'Offer',
  {
    booking: ref('Booking'),
    chef: ref('Chef'),
    sentAt: Date,
    expiresAt: { type: Date, required: true },
    respondedAt: Date,
    status: choice(['pending', 'accepted', 'rejected', 'expired', 'withdrawn']),
    distanceMetres: Number,
    travelMinutes: Number,
  },
  (s) => s.index({ booking: 1 }, { unique: true, partialFilterExpression: { status: 'pending' } }),
);
// Reserve every occupied minute including travel in one future transaction.
// A unique start timestamp alone would allow partially overlapping reservations.
export const ScheduleHold = make(
  'ScheduleHold',
  {
    booking: ref('Booking'),
    chef: ref('Chef'),
    minutes: {
      type: [Date],
      validate: (a) => a.length > 0 && a.every((d) => d.getTime() % 60000 === 0),
    },
    expiresAt: Date,
  },
  (s) => {
    s.index({ chef: 1, minutes: 1 }, { unique: true });
    s.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  },
);
export const IngredientList = make('IngredientList', {
  booking: { ...ref('Booking'), unique: true },
  lines: [
    {
      ingredient: amount,
      arrangedBy: ref('User', false),
      arrangedAt: Date,
      editedBy: ref('User', false),
    },
  ],
});
export const Message = make(
  'Message',
  {
    booking: ref('Booking'),
    sender: ref('User'),
    text: required,
    kind: choice(['text', 'ingredients', 'time-request', 'status']),
  },
  (s) => s.index({ booking: 1, createdAt: 1 }),
);
export const Challenge = make(
  'Challenge',
  {
    user: ref('User'),
    booking: ref('Booking', false),
    purpose: choice(['login', 'start', 'end']),
    digest: hidden,
    attempts: integer(),
    expiresAt: { type: Date, required: true },
    consumedAt: Date,
  },
  (s) => s.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
);
export const Payment = make('Payment', {
  booking: ref('Booking'),
  method: choice(['upi', 'card', 'cash']),
  mode: choice(['test', 'cash']),
  providerOrderId: String,
  providerPaymentId: String,
  idempotencyKey: { ...required, unique: true },
  amountINR: integer(),
  status: choice(['pending', 'authorised', 'paid', 'failed', 'partially-refunded', 'refunded']),
  refunds: [{ providerId: String, amountINR: integer(), status: String }],
});
export const Earning = make('Earning', {
  booking: { ...ref('Booking'), unique: true },
  chef: ref('Chef'),
  netINR: integer(),
  status: choice(['pending', 'payable', 'paid']),
  paidAt: Date,
});
export const Rating = make(
  'Rating',
  {
    booking: ref('Booking'),
    author: ref('User'),
    recipient: ref('User'),
    score: { ...integer(1), max: 5 },
    comment: String,
  },
  (s) => s.index({ booking: 1, author: 1 }, { unique: true }),
);
export const Ticket = make('Ticket', {
  booking: ref('Booking', false),
  owner: ref('User'),
  assignee: ref('User', false),
  kind: choice(['complaint', 'sos', 'support']),
  description: required,
  status: choice(['open', 'in-review', 'resolved']),
  resolution: String,
});
export const PolicyRevision = make('PolicyRevision', {
  version: { ...integer(1), unique: true },
  changedBy: ref('User'),
  tiers: [
    embedded({ hours: integer(1), rupees: integer(), people: integer(1), dishes: integer() }),
  ],
  publishedAt: Date,
});
