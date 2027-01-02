'use client';
import { useEffect, useState, useRef } from 'react';
import {
  MapPin,
  ChevronDown,
  ChevronRight,
  CalendarDays,
  CircleHelp,
  ShieldCheck,
  ReceiptText,
  Check,
  X,
  ArrowLeft,
  UserRound,
  Clock3,
  Users,
  Menu as MenuIcon,
  BookOpen,
  Settings2,
} from 'lucide-react';
import { services } from '../shared/catalogue.mjs';
import { visitLimits, quoteInput, quote } from '../shared/planner.mjs';
import { policy, rupees } from '../shared/policy.mjs';
import { Logo, Action, CuisinePicker, Modal, Person, toggle } from './ui';
import { Occasions, MenuStep, Details, Review, SignIn, Visit } from './booking';
import { Workspace } from './workspace';

const steps = ['Cuisine', 'Occasion', 'Menu', 'Details', 'Review'];
const heading = [
  'What are you craving?',
  'What’s the occasion?',
  'Plan your menu',
  'Where and when?',
  'Review your booking',
];
const intro = [
  'Pick one or more cuisines for your meal.',
  'Choose a category for your meal.',
  'Choose a food preference, then pick a pack or build your own menu.',
  'Tell your cook about the visit and your kitchen.',
  'Check your choices and preview how you’ll pay.',
];
const roles = ['Customer', 'Chef', 'Admin'];
function fresh() {
  return {
    cuisines: [],
    occasion: '',
    diet: '',
    people: 2,
    tier: 0,
    items: [],
    address: '',
    pin: '',
    when: 'Now',
    date: '',
    time: '',
    pack: null,
    gasBurners: policy.cooktop.defaultGas,
    inductionZones: policy.cooktop.defaultInduction,
    oven: false,
    cooker: false,
    mixer: false,
    prepared: [],
    allergies: '',
    spice: 'Medium',
    method: 'Cash',
  };
}
const cities = [
  'Bengaluru',
  'Delhi',
  'Mumbai',
  'Hyderabad',
  'Pune',
  'Gurugram',
  'Chennai',
  'Kolkata',
];
function Progress({ step, go }) {
  return (
    <nav className="steps" aria-label="Booking steps">
      {steps.map((label, n) => (
        <div key={label} className={n <= step ? 'reached' : ''}>
          {n > 0 && <i />}
          <button
            data-label={label}
            aria-label={label}
            disabled={n >= step}
            aria-current={step === n ? 'step' : undefined}
            onClick={() => go(n)}
          >
            <span>{n < step ? <Check size={16} strokeWidth={3} /> : n + 1}</span>
            {label}
          </button>
        </div>
      ))}
    </nav>
  );
}
function BookingAside({ d, step, go, select, next, user, open, city, checking }) {
  const tier = policy.tiers[d.tier];
  const start = step < 2;
  const fit = visitLimits(d);
  const caption = checking
    ? 'Checking…'
    : step === 4
      ? 'Preview booking'
      : (step === 2 || (step === 3 && d.pack)) && !fit.ok
        ? 'Edit visit'
        : 'Continue';
  const count = d.cuisines.length;
  const price = (
    <div className="row apart price">
      <div>
        <span>{start ? 'Starting from' : 'Visit price'}</span>
        <strong>
          {rupees(start ? policy.tiers[0].rupees : tier.rupees)}{' '}
          <small>/ {start ? policy.tiers[0].hours : tier.hours} hr</small>
        </strong>
      </div>
      <button className="link" onClick={() => open('Prices & limits')}>
        View pricing
      </button>
    </div>
  );
  return (
    <>
      <aside className="summary">
        <div className="card">
          <h2 className="row">
            <ReceiptText className="orange" size={22} /> Your booking
          </h2>
          {step === 0 && (
            <div className={'introArt ' + (count ? 'mini' : '')}>
              <div className="cookArt" aria-hidden />
              {!count && (
                <>
                  <h3>A chef in your kitchen</h3>
                  <p>You provide the ingredients. Your cook handles prep, cooking and cleanup.</p>
                </>
              )}
            </div>
          )}
          {count > 0 && (
            <div className="recap">
              <div className="row apart">
                <b>Cuisines</b>
                {step > 0 && (
                  <button className="link" onClick={() => go(0)}>
                    Edit
                  </button>
                )}
              </div>
              <div className="tags">
                {d.cuisines.map((a) =>
                  step === 0 ? (
                    <button key={a} onClick={() => select(toggle(d.cuisines, a))}>
                      {a}
                      <X size={13} />
                    </button>
                  ) : (
                    <span key={a}>{a}</span>
                  ),
                )}
              </div>
              {d.occasion && (
                <div className="row apart">
                  <span>Occasion</span>
                  <b>{d.occasion}</b>
                </div>
              )}
              {step >= 2 && (
                <>
                  <div className="row apart">
                    <span className="row">
                      <Users size={17} />
                      People
                    </span>
                    <b>{d.people}</b>
                  </div>
                  <div className="row apart">
                    <span className="row">
                      <Clock3 size={17} />
                      Duration
                    </span>
                    <b>{tier.hours} hr</b>
                  </div>
                  <div className="row apart">
                    <span>Counted dishes</span>
                    <b>
                      {fit.dishes} / {fit.cap}
                    </b>
                  </div>
                  <div className="row apart">
                    <span>Cooking estimate</span>
                    <b>{d.pack && !fit.ok ? 'Check setup' : fit.minutes + ' min'}</b>
                  </div>
                  {d.pack && (
                    <div className="packSummary">
                      <strong>{policy.delight.name}</strong>
                      <p>{d.items.map((x) => x.name).join(' · ')}</p>
                    </div>
                  )}
                  {step === 2 && !fit.ok && !d.pack && (
                    <div className="notice">
                      {fit.upgrade
                        ? 'Allow at least ' + fit.upgrade.hours + ' hr for this menu.'
                        : 'Remove dishes to fit this visit.'}
                    </div>
                  )}
                </>
              )}
              {step > 2 && (
                <div className="row apart">
                  <span>Location</span>
                  <b>{city}</b>
                </div>
              )}
            </div>
          )}
          {price}
          {(step !== 3 || user) && (
            <Action disabled={checking} onClick={next}>
              {caption}
            </Action>
          )}
        </div>
        <div className="trust row">
          <ShieldCheck size={17} /> ID &amp; background verified cooks
        </div>
      </aside>
      <div className="mobileBar" hidden={step === 3 && !user}>
        <button aria-label="View pricing" onClick={() => open('Prices & limits')}>
          <small>{start ? 'Starting from' : 'Visit price'}</small>
          <strong>
            {rupees(start ? policy.tiers[0].rupees : tier.rupees)}{' '}
            <small>/ {start ? policy.tiers[0].hours : tier.hours} hr</small>
          </strong>
        </button>
        {(step !== 3 || user) && (
          <Action disabled={checking} onClick={next}>
            {caption}
          </Action>
        )}
      </div>
    </>
  );
}

export default function Kukkaro({ standalone = false }) {
  const [d, setD] = useState(fresh),
    [step, setStep] = useState(0),
    [role, setRole] = useState('Customer');
  const [modal, open] = useState(''),
    [city, setCity] = useState(cities[0]),
    [user, login] = useState(false),
    [error, warn] = useState('');
  const [visit, setVisit] = useState(null);
  const [checked, setChecked] = useState(null),
    [checking, setChecking] = useState(false);
  const request = useRef(null);
  const cancelCheck = () => {
    request.current?.abort();
    request.current = null;
    setChecking(false);
  };
  const fit = visitLimits(d);
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => warn(''), 4000);
    return () => clearTimeout(timer);
  }, [error]);
  const close = () => open('');
  const patch = (changes) => {
    warn('');
    cancelCheck();
    setD((prev) => {
      const updated = { ...prev, ...changes };
      if (
        prev.people !== updated.people ||
        prev.address !== updated.address ||
        prev.pin !== updated.pin
      )
        updated.prepared = [];
      else if (changes.items)
        updated.prepared = prev.prepared.filter((id) => changes.items.some((x) => x.id === id));
      return updated;
    });
  };
  const go = (n) => {
    cancelCheck();
    close();
    warn('');
    setStep(n);
    window.scrollTo(0, 0);
  };
  const choose = (cs) => {
    if (d.pack && !cs.includes(policy.delight.cuisine))
      return patch({ cuisines: cs, pack: null, items: [] });
    patch({ cuisines: cs, items: d.items.filter((x) => x.cuisines.some((c) => cs.includes(c))) });
  };
  const switchRole = (name) => {
    cancelCheck();
    setRole(name);
    close();
    window.scrollTo(0, 0);
  };
  const reset = () => {
    setD(fresh());
    go(0);
  };
  const next = async () => {
    if (step === 0 && !d.cuisines.length) return warn('Pick at least one cuisine to continue.');
    if (step === 1 && !d.occasion) return warn('Choose an occasion to continue.');
    if (step === 2 && !d.diet) return warn('Choose Veg or Non-veg to continue.');
    if ((step === 2 || (step === 3 && d.pack && user)) && !fit.ok) return open('Adjust your visit');
    if (step === 2 && !d.items.length) return warn('Add a dish to your menu to continue.');
    if (step === 3 || step === 4) {
      if (!user) return open('Sign in');
      if (!d.address.trim() || !/^[1-9]\d{5}$/.test(d.pin)) {
        if (step === 4) go(3);
        return warn('Enter a street address and a valid six-digit PIN code.');
      }
      const body = quoteInput(d);
      const local = quote(body);
      if (!local.ok) {
        if (step === 4) go(3);
        if (local.errors[0].startsWith('Confirm'))
          document.getElementById('prep')?.scrollIntoView({ block: 'center' });
        return warn(local.errors[0]);
      }
      if (step === 3) {
        if (request.current) return;
        const live = !standalone;
        let result = local;
        if (live) {
          const controller = new AbortController();
          request.current = controller;
          setChecking(true);
          const timeout = setTimeout(() => controller.abort(), 10000);
          try {
            const res = await fetch('/api/quote', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
              signal: controller.signal,
            });
            result = await res.json();
            if (request.current !== controller) return;
            if (!res.ok || !result.ok) return warn(result.errors?.[0] || 'Please check your menu.');
            if (
              result.price?.totalINR !== local.price.totalINR ||
              result.price?.policyVersion !== policy.version
            )
              return warn('Prices have changed. Refresh to get the latest rates.');
          } catch {
            if (request.current === controller)
              warn('Could not verify the price. Check your connection and retry.');
            return;
          } finally {
            clearTimeout(timeout);
            if (request.current === controller) cancelCheck();
          }
        }
        setChecked({ result, live });
        return go(4);
      }
    }
    if (step === 4) {
      setVisit({ ...d, city });
      go(5);
      return;
    }
    go(step + 1);
  };
  const navigateHome = () => {
    switchRole('Customer');
    if (step === 5) reset();
    else go(0);
  };
  const menuLinks = (
    <>
      <button onClick={() => open('My bookings')}>
        <CalendarDays size={19} />
        My bookings
      </button>
      <button onClick={() => open('Help & safety')}>
        <CircleHelp size={19} />
        Help
      </button>
      <button className="login" onClick={() => open(user ? 'My account' : 'Sign in')}>
        <UserRound size={18} />
        {user ? 'My account' : 'Sign in'}
      </button>
    </>
  );
  const rolePicker = (
    <div className="rolePicker">
      {roles.map((r) => (
        <button key={r} onClick={() => switchRole(r)} aria-pressed={role === r}>
          {r}
        </button>
      ))}
    </div>
  );
  let body;
  if (role !== 'Customer')
    body = <Workspace key={role} role={role} change={switchRole} open={open} />;
  else if (step === 5 && visit) body = <Visit d={visit} open={open} reset={reset} />;
  else
    body = (
      <main className="wrap booking">
        <Progress step={step} go={go} />
        <div className="layout">
          <section className="builder">
            {step > 0 && (
              <button className="back" onClick={() => go(step - 1)}>
                <ArrowLeft size={16} />
                Back
              </button>
            )}
            <h1>
              {heading[step]}
              {step === 0 && (
                <svg
                  className="rays"
                  width="34"
                  height="30"
                  viewBox="0 0 34 30"
                  fill="none"
                  aria-hidden
                >
                  <path
                    d="M4 12L8 3M13 17l12-9M18 25l12-1"
                    stroke="currentColor"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </h1>
            <p className="lead">{intro[step]}</p>
            {step === 0 && <CuisinePicker selection={d.cuisines} change={choose} />}
            {step === 1 && <Occasions d={d} patch={patch} />}
            {step === 2 && <MenuStep d={d} patch={patch} open={open} />}
            {step === 3 && (
              <Details
                d={d}
                patch={patch}
                go={go}
                city={city}
                open={open}
                user={user}
                login={login}
              />
            )}
            {step === 4 && (
              <Review {...checked} d={d} patch={patch} city={city} go={go} open={open} />
            )}
            {step === 0 && (
              <button className="how" onClick={() => open('How it works')}>
                <BookOpen size={18} />
                How Kukkaro works
                <ChevronRight size={16} />
              </button>
            )}
          </section>
          <BookingAside {...{ d, step, go, select: choose, next, user, open, city, checking }} />
        </div>
        {error && (
          <div role="alert" className="error" onClick={() => warn('')}>
            {error}
            <X size={16} />
          </div>
        )}
      </main>
    );
  return (
    <div className={role === 'Customer' && step < 5 ? 'app bookingMode' : 'app'}>
      <header>
        <div className="wrap top">
          <button onClick={navigateHome} aria-label="Kukkaro home">
            <Logo />
          </button>
          {role === 'Customer' ? (
            <>
              <div className="vline" />
              <button className="city" onClick={() => open('Select city')}>
                <MapPin className="orange" size={18} />
                {city}
                <ChevronDown size={15} />
              </button>
              <div className="desktopNav">{menuLinks}</div>
            </>
          ) : (
            <div className="desktopNav">{rolePicker}</div>
          )}
          <button className="mobileNav" aria-label="Open navigation" onClick={() => open('Menu')}>
            <MenuIcon size={23} />
          </button>
        </div>
      </header>
      {body}
      <footer className="wrap">
        <div className="row">
          <Settings2 size={16} />
          Phase 2 · Delight
        </div>
        {rolePicker}
        <span>Sample data only</span>
      </footer>
      {modal && (
        <Modal key={modal} title={modal} close={close}>
          {modal === 'Menu' && (
            <div className="stack">
              <div className="profileMenu">{menuLinks}</div>
              <strong>Preview as</strong>
              {rolePicker}
            </div>
          )}
          {modal === 'Select city' && (
            <div className="profileMenu">
              <p>Choose a city for this preview.</p>
              {cities.map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    if (c !== city) {
                      patch({ address: '', pin: '', prepared: [] });
                      if (step === 4) go(3);
                    }
                    setCity(c);
                    close();
                  }}
                >
                  <MapPin size={16} />
                  {c}
                  {city === c && <Check size={18} className="orange" />}
                </button>
              ))}
            </div>
          )}
          {modal === 'Sign in' && (
            <SignIn
              done={() => {
                login(true);
                close();
              }}
            />
          )}
          {modal === 'My account' && (
            <div className="stack">
              <Person name="Demo customer" sub={city} chef={false} />
              <b>Preview as</b>
              {rolePicker}
              <button
                className="outline"
                onClick={() => {
                  login(false);
                  if (step === 4) go(3);
                  close();
                }}
              >
                Sign out of preview
              </button>
            </div>
          )}
          {modal === 'My bookings' && (
            <div className="stack">
              {visit ? (
                <>
                  <Person sub={'Sample visit · ' + visit.city} />
                  <p>
                    {visit.occasion} for {visit.people} ·{' '}
                    {visit.items.map((i) => i.name).join(', ')}
                  </p>
                  <Action
                    onClick={() => {
                      switchRole('Customer');
                      go(5);
                    }}
                  >
                    View sample visit
                  </Action>
                </>
              ) : (
                <>
                  <div className="cookArt" />
                  <h3>No bookings yet</h3>
                  <p>Your visits will appear here once you book a cook.</p>
                  <Action
                    onClick={() => {
                      switchRole('Customer');
                      close();
                    }}
                  >
                    Plan a meal
                  </Action>
                </>
              )}
            </div>
          )}
          {modal === 'How it works' && (
            <div className="stack">
              <Person
                name="Choose your meal"
                sub="Pick cuisines, dishes and a time that suits you."
              />
              <p>
                We’ll match you with a verified cook. You arrange the ingredients using a shared
                list, then your cook visits your home.
              </p>
              <strong>Included in the booked time</strong>
              <p>{services.join(' · ')}</p>
              <Action onClick={() => open('Prices & limits')}>See visit prices</Action>
            </div>
          )}
          {modal === 'Adjust your visit' && (
            <div className="stack">
              <p>{fit.errors.join(' ')}</p>
              {fit.upgrade && (
                <Action
                  arrow={false}
                  onClick={() => {
                    patch({ pack: null, tier: policy.tiers.indexOf(fit.upgrade) });
                    close();
                  }}
                >
                  {d.pack ? 'Use regular menu · ' : 'Switch to '}
                  {fit.upgrade.hours} hr · {rupees(fit.upgrade.rupees)}
                </Action>
              )}
              <button
                className="outline"
                onClick={() => {
                  close();
                  if (d.pack && step !== 2) go(2);
                  requestAnimationFrame(() =>
                    document
                      .getElementById(d.pack ? 'delight' : 'my-menu')
                      ?.scrollIntoView({ block: 'start' }),
                  );
                }}
              >
                {d.pack ? 'Edit pack' : 'Edit dishes'}
              </button>
            </div>
          )}
          {modal === 'Prices & limits' && (
            <div className="stack">
              {policy.tiers.map((t) => (
                <div key={t.hours} className="row apart">
                  <strong>{t.hours} hr</strong>
                  <span>
                    Up to {t.people} people · {t.dishes} dishes
                  </span>
                  <b>{rupees(t.rupees)}</b>
                </div>
              ))}
              <p>
                For up to {policy.smallParty.throughPeople} people, the maximum is{' '}
                {policy.smallParty.dishCap} dishes. Rice, salad, raita, chutney and papad are free
                of the dish count. Breads count as one dish.
              </p>
              <p>
                Extra time costs {rupees(policy.extraTime.rupees)} per {policy.extraTime.minutes}{' '}
                minutes with your approval. You supply ingredients.
              </p>
              <div className="notice">
                Regular menus add each dish’s cooking time, including exempt items. The Delight pack
                allows rice and the main to cook together on two gas or induction zones. Biryani and
                Rajma Chawal count as mains. Times are estimates for your group. Arrange any advance
                prep before the cook arrives.
              </div>
            </div>
          )}
          {modal === 'Help & safety' && (
            <div className="profileMenu">
              {[
                'How it works',
                'Prices & limits',
                'Cancellation & refunds',
                'Contact support',
                'SOS',
              ].map((x) => (
                <button key={x} onClick={() => open(x)}>
                  {x}
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
          )}
          {modal === 'Cancellation & refunds' && (
            <div className="stack">
              <p>If no cook accepts, choose another slot or request a refund.</p>
              <p>
                Cancellation windows, fees and refund timelines are pending approval. This preview
                cannot charge, cancel or refund a booking.
              </p>
              <button className="outline" onClick={() => open('Contact support')}>
                Contact support
              </button>
            </div>
          )}
          {modal === 'Contact support' && (
            <div className="stack">
              <p>Support and complaints preview. Messages stay on this device and are not sent.</p>
              <textarea placeholder="Describe your concern" aria-label="Concern" />
              <Action arrow={false} onClick={close}>
                Close preview
              </Action>
            </div>
          )}
          {modal === 'SOS' && (
            <div className="stack">
              <div className="notice">Demo only. No alert has been sent.</div>
              <p>
                In an emergency, contact local emergency services directly. This screen cannot place
                calls or share your location.
              </p>
              <button className="outline" onClick={close}>
                Close
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
