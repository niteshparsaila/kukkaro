import { useState } from 'react';
import { Pencil, Star } from 'lucide-react';
import { catalogue, cuisines } from '../shared/catalogue.mjs';
import { policy, rupees } from '../shared/policy.mjs';
import { Field, Person, Action, CheckRow, Chips, Modal, toggle } from './ui';

const sample = {
  area: 'Indiranagar, Bengaluru',
  menu: 'Paneer Butter Masala, Steamed Rice, Roti',
  slot: 'Today at 7 pm',
};
function ChefDesk({ tab, open }) {
  const [form, change] = useState({
    name: 'Anita Rao',
    skills: ['North Indian'],
    from: '08:00',
    until: '18:00',
    day: 'Mon',
    active: true,
    checks: [],
    otp: '',
    accepted: 'pending',
    review: false,
    score: 0,
    shifts: {},
  });
  const patch = (data) => change({ ...form, ...data });
  const shift = form.shifts[form.day] || { from: '08:00', until: '18:00', active: true };
  const move = (data) => patch({ shifts: { ...form.shifts, [form.day]: { ...shift, ...data } } });
  if (tab === 'Profile')
    return (
      <section className="panel stack">
        <h2>Cook onboarding</h2>
        <Field label="Display name" value={form.name} change={(name) => patch({ name })} />
        <h3>Cuisine skills</h3>
        <div className="chips">
          {cuisines.map((c) => (
            <button
              aria-pressed={form.skills.includes(c)}
              key={c}
              onClick={() => patch({ skills: toggle(form.skills, c) })}
            >
              {c}
            </button>
          ))}
        </div>
        <strong>Verification</strong>
        <p>
          Identity check and background check · {form.review ? 'In review (sample)' : 'Pending'}
        </p>
        <p>Do not provide personal documents. This prototype has no upload service.</p>
        <Action arrow={false} onClick={() => patch({ review: true })} disabled={form.review}>
          Preview submission
        </Action>
      </section>
    );
  if (tab === 'Availability')
    return (
      <section className="panel stack">
        <h2>Working hours</h2>
        <Chips
          values={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}
          value={form.day}
          change={(day) => patch({ day })}
        />
        <CheckRow checked={shift.active} change={(active) => move({ active })}>
          Accept visits on {form.day}
        </CheckRow>
        {shift.active && (
          <div className="two">
            {['from', 'until'].map((k) => (
              <Field
                key={k}
                type="time"
                label={k === 'from' ? 'Start (IST)' : 'Finish (IST)'}
                value={shift[k]}
                change={(v) => move({ [k]: v })}
              />
            ))}
          </div>
        )}
        <div className="notice">
          Sample shift only. Travel and overlapping visit checks are planned for Phase 3.
        </div>
      </section>
    );
  if (tab === 'Earnings')
    return (
      <div className="panel stack">
        <h2>This week</h2>
        <div className="row apart">
          <h1>₹2,150</h1>
          <span>7 sample visits</span>
        </div>
        <p>Illustrative earnings only. Payout rules are pending.</p>
        {[
          ['Monday', '₹550'],
          ['Tuesday', '₹900'],
          ['Wednesday', '₹700'],
        ].map(([a, b]) => (
          <div className="row apart divided" key={a}>
            <b>{a}</b>
            {b}
          </div>
        ))}
      </div>
    );
  return (
    <div className="split">
      <div className="panel stack">
        <div className="row apart">
          <h2>Visit request</h2>
          <span className="status">{form.accepted}</span>
        </div>
        <Person name="Riya S." sub={sample.area} chef={false} />
        <b>
          {sample.slot} · {policy.tiers[0].hours} hr · 3 people
        </b>
        <p>{sample.menu}</p>
        <p>Mild spice · No peanuts</p>
        {form.accepted === 'pending' ? (
          <>
            <p>Offer window · {policy.offerSeconds} seconds</p>
            <div className="two">
              <button className="outline" onClick={() => patch({ accepted: 'declined' })}>
                Decline
              </button>
              <Action arrow={false} onClick={() => patch({ accepted: 'accepted' })}>
                Accept
              </Action>
            </div>
          </>
        ) : (
          <>
            <button className="outline" onClick={() => patch({ accepted: 'pending' })}>
              Reset sample offer
            </button>
            {form.accepted === 'accepted' && (
              <>
                <Field
                  label="Start or end OTP (demo)"
                  inputMode="numeric"
                  value={form.otp}
                  change={(otp) => patch({ otp })}
                />
                <p>OTP timing and extra time requests are inactive.</p>
                <b>Rate customer after service</b>
                <div className="row">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} aria-label={n + ' stars'} onClick={() => patch({ score: n })}>
                      <Star color="#e99525" fill={form.score >= n ? '#e99525' : 'none'} />
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
      <div className="panel stack">
        <h3>Hygiene checklist</h3>
        {[
          'Wash hands',
          'Check clean utensils',
          'Confirm allergies',
          'Separate raw and cooked food',
          'Clean work surfaces',
        ].map((a) => (
          <CheckRow
            key={a}
            checked={form.checks.includes(a)}
            change={() => patch({ checks: toggle(form.checks, a) })}
          >
            {a}
          </CheckRow>
        ))}
        <div className="row apart">
          <button className="link" onClick={() => open('Contact support')}>
            Support
          </button>
          <button className="sos" onClick={() => open('SOS')}>
            SOS
          </button>
        </div>
      </div>
    </div>
  );
}
function AdminDesk({ tab }) {
  const [list, setList] = useState(catalogue),
    [plans, setPlans] = useState(policy.tiers),
    [review, mark] = useState('Pending'),
    [ticket, update] = useState('Open');
  const [search, query] = useState(''),
    [edit, setEdit] = useState(null),
    [notes, setNotes] = useState('');
  if (tab === 'Bookings')
    return (
      <section className="panel stack">
        <div className="row apart">
          <h2>Visit #KK102</h2>
          <span className="status">Assigned</span>
        </div>
        <Person name="Riya S." sub={sample.area} chef={false} />
        <p>{sample.slot} · 3 people</p>
        <b>{sample.menu}</b>
        <Person />
        <p>Cash after visit · {rupees(policy.tiers[0].rupees)}</p>
      </section>
    );
  if (tab === 'Cooks')
    return (
      <section className="panel stack">
        <h2>Review application</h2>
        <Person name="Kiran N." sub="South Indian · Bengaluru" />
        <p>Identity and background checks passed in sample record.</p>
        <div className="row apart">
          <b>Decision</b>
          {review}
        </div>
        <Chips values={['Pending', 'Approved', 'Rejected']} value={review} change={mark} />
      </section>
    );
  if (tab === 'Complaints')
    return (
      <section className="panel stack">
        <h2>Support ticket #145</h2>
        <p>Customer reported a delayed arrival. Check the visit timeline.</p>
        <Field label="Resolution notes" value={notes} change={setNotes} />
        <Chips values={['Open', 'In review', 'Resolved']} value={ticket} change={update} />
      </section>
    );
  if (tab === 'Pricing')
    return (
      <div className="panel stack">
        <h2>Visit prices & limits</h2>
        {plans.map((p, i) => (
          <div className="plan" key={i}>
            <b>{p.hours} hr</b>
            {['rupees', 'people', 'dishes'].map((a, n) => (
              <Field
                type="number"
                min={1}
                key={a}
                label={['Price (₹)', 'People', 'Dishes'][n]}
                value={p[a]}
                change={(v) => setPlans(plans.map((t, j) => (i === j ? { ...t, [a]: v } : t)))}
              />
            ))}
          </div>
        ))}
        <div className="notice">
          Draft only. The booking screens continue to use the original prices.
        </div>
        <button className="outline" onClick={() => setPlans(policy.tiers)}>
          Reset prices
        </button>
      </div>
    );
  return (
    <section className="panel stack">
      <h2>Dish catalogue</h2>
      <Field label="Find a dish or alias" value={search} change={query} type="search" />
      {list
        .filter((x) =>
          [x.name, ...x.aliases].join(' ').toLowerCase().includes(search.toLowerCase()),
        )
        .map((x) => (
          <button className="row apart divided" key={x.key} onClick={() => setEdit(x)}>
            <div>
              <b>{x.name}</b>
              <p>
                {x.common ? 'All cuisines' : x.cuisines.join(', ')} · {x.variants.length} variant(s)
              </p>
            </div>
            <Pencil size={17} />
          </button>
        ))}
      {edit && (
        <Modal title="Edit dish draft" close={() => setEdit(null)}>
          <div className="stack">
            <Field
              label="Dish name"
              value={edit.name}
              change={(name) => setEdit({ ...edit, name })}
            />
            {edit.variants.map((v, i) => (
              <Field
                key={v.diet}
                label={v.diet + ' cooking time (min)'}
                type="number"
                min={1}
                value={v.minutes ?? ''}
                change={(minutes) =>
                  setEdit({
                    ...edit,
                    variants: edit.variants.map((t, j) => (i === j ? { ...t, minutes } : t)),
                  })
                }
              />
            ))}
            <Action
              disabled={!edit.name.trim()}
              onClick={() => {
                setList(list.map((x) => (x.key === edit.key ? edit : x)));
                setEdit(null);
              }}
            >
              Save preview
            </Action>
          </div>
        </Modal>
      )}
    </section>
  );
}
export function Workspace({ role, open }) {
  const chef = role === 'Chef',
    tabs = chef
      ? ['Requests', 'Profile', 'Availability', 'Earnings']
      : ['Bookings', 'Cooks', 'Dishes', 'Pricing', 'Complaints'];
  const [tab, select] = useState(tabs[0]);
  return (
    <main className="wrap desk stack">
      <h1>{chef ? 'Chef dashboard' : 'Admin workspace'}</h1>
      <p>Preview data only. Changes stay in this workspace until you leave.</p>
      <Chips values={tabs} value={tab} change={select} />
      {chef ? <ChefDesk tab={tab} open={open} /> : <AdminDesk tab={tab} />}
    </main>
  );
}
