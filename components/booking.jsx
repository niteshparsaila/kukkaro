import { useState } from 'react';
import {
  Check,
  PartyPopper,
  Sun,
  Sparkles,
  CakeSlice,
  GlassWater,
  CalendarHeart,
  Pencil,
  Star,
  Send,
  MapPin,
} from 'lucide-react';
import { policy, rupees } from '../shared/policy.mjs';
import { CookingZones, PackFit, kitchenLabel, Timing } from './Delight';
import { missingEquipment, scheduleChecks, timeLabel } from '../shared/planner.mjs';
import { occasions, services } from '../shared/catalogue.mjs';
import { Action, CheckRow, Chips, Field, Person, Modal, toggle } from './ui';

const iconList = [Sun, CalendarHeart, Sparkles, CakeSlice, PartyPopper, GlassWater];
export function Occasions({ d, patch }) {
  return (
    <div className="two">
      {occasions.map((name, i) => {
        const Icon = iconList[i];
        return (
          <button
            className="occasion"
            key={name}
            aria-pressed={d.occasion === name}
            onClick={() => patch({ occasion: name })}
          >
            <span>
              <Icon size={26} />
            </span>
            {name}
            {d.occasion === name && <Check size={18} />}
          </button>
        );
      })}
    </div>
  );
}
export { MenuStep } from './MenuStep';
export function SignIn({ done }) {
  const [phone, setPhone] = useState(''),
    [otp, setOtp] = useState(''),
    [sent, setSent] = useState(false);
  return (
    <div className="stack">
      <p>This is a local demo. Use a sample number. No SMS will be sent.</p>
      {!sent ? (
        <>
          <Field
            label="Mobile number (+91)"
            inputMode="numeric"
            maxLength="10"
            value={phone}
            change={(v) => setPhone(v.replace(/\D/g, ''))}
            placeholder="10-digit mobile number"
          />
          <button className="link self" onClick={() => setPhone('9000000000')}>
            Use demo number
          </button>
          <Action disabled={!/^[6-9]\d{9}$/.test(phone)} onClick={() => setSent(true)}>
            Get demo OTP
          </Action>
        </>
      ) : (
        <>
          <Field
            label="Enter demo OTP 1234"
            inputMode="numeric"
            maxLength="4"
            value={otp}
            change={setOtp}
            placeholder="4 digits"
          />
          {otp.length === 4 && otp !== '1234' && <small>Use 1234 for this preview.</small>}
          <Action disabled={otp !== '1234'} onClick={done}>
            Verify & continue
          </Action>
          <button
            className="link"
            onClick={() => {
              setSent(false);
              setOtp('');
            }}
          >
            Change number
          </button>
        </>
      )}
    </div>
  );
}
export function Details({ d, patch, city, open, user, login, go }) {
  if (!user)
    return (
      <div className="panel stack">
        <h3>Sign in to add your address</h3>
        <SignIn
          done={() => {
            login(true);
            patch({});
          }}
        />
      </div>
    );
  const ready = d.items.filter((i) => i.prep.length);
  const missing = missingEquipment(d.items, d);
  const tools = [...new Set(d.items.flatMap((x) => x.utensils))];
  const checks = scheduleChecks(d.items, d);
  return (
    <div className="stack">
      <div className="panel stack">
        <div className="row apart">
          <h3>Visit address</h3>
          <button
            className="link"
            onClick={() =>
              patch({
                address: '12, Sample Apartments',
                pin: {
                  Bengaluru: '560001',
                  Delhi: '110001',
                  Mumbai: '400001',
                  Hyderabad: '500001',
                  Pune: '411001',
                  Chennai: '600001',
                  Kolkata: '700001',
                  Gurugram: '122001',
                }[city],
              })
            }
          >
            Use sample
          </button>
        </div>
        <div className="row apart">
          <span className="row">
            <MapPin size={17} />
            {city}
          </span>
          <button className="link" onClick={() => open('Select city')}>
            Change city
          </button>
        </div>
        <Field
          label="Flat, building and street"
          placeholder="Use a sample address"
          value={d.address}
          change={(address) => patch({ address })}
        />
        <Field
          label="PIN code"
          placeholder="6 digits"
          inputMode="numeric"
          maxLength="6"
          value={d.pin}
          change={(pin) => patch({ pin })}
        />
        <h3>When should your cook arrive?</h3>
        <Chips values={['Now', 'Later']} value={d.when} change={(when) => patch({ when })} />
        {d.when === 'Later' && (
          <div className="two">
            <Field type="date" label="Date" value={d.date} change={(date) => patch({ date })} />
            <Field
              type="time"
              label="Time (IST)"
              value={d.time}
              change={(time) => patch({ time })}
            />
          </div>
        )}
        {ready.length > 0 && (
          <div className="notice prepBox" id="prep">
            <strong>Advance preparation</strong>
            <p>
              {d.when === 'Now'
                ? 'For Now, confirm each item is ready or choose Later.'
                : 'Please finish these steps before the cook arrives.'}
            </p>
            {ready.map((item) => (
              <div key={item.id} className="prepItem">
                <CheckRow
                  checked={d.prepared.includes(item.id)}
                  change={() => patch({ prepared: toggle(d.prepared, item.id) })}
                >
                  <b>{item.name} prep is done</b>
                </CheckRow>
                {item.prep.map((p) => (
                  <p key={p.kind}>
                    {timeLabel(p.minutes)} · {p.instructions}
                  </p>
                ))}
              </div>
            ))}
            {d.when === 'Now' && checks.errors.length > 0 && (
              <button className="link" onClick={() => patch({ when: 'Later' })}>
                Choose Later instead
              </button>
            )}
          </div>
        )}
        {d.when === 'Later' &&
          d.date &&
          d.time &&
          [...checks.errors, ...checks.warnings].map((msg) => (
            <div className="notice" role="status" key={msg}>
              {msg}
            </div>
          ))}
      </div>
      <div className="panel stack">
        <h3>Kitchen equipment</h3>
        <CookingZones d={d} patch={patch} />
        {Object.entries({ oven: 'Oven', cooker: 'Pressure cooker', mixer: 'Mixer' }).map(
          ([key, label]) => (
            <CheckRow key={key} checked={d[key]} change={(v) => patch({ [key]: v })}>
              {label}
            </CheckRow>
          ),
        )}
        {d.pack && <PackFit d={d} patch={patch} go={go} />}
        {missing.length > 0 && (
          <div className="notice" role="status">
            <strong>Check your equipment</strong>
            {missing.map((g) => (
              <div key={g.name}>
                Missing {g.name === 'burner' ? 'gas or induction zone' : g.name} for{' '}
                {g.dishes.join(', ')}.
              </div>
            ))}
            <p>Arrange these tools or edit the menu.</p>
          </div>
        )}
        {tools.length > 0 && <p className="small">Also have these ready · {tools.join(', ')}</p>}
        <Field
          label="Allergies or dietary needs"
          value={d.allergies}
          change={(allergies) => patch({ allergies })}
          placeholder="Example: no peanuts"
        />
        <strong>Spice level</strong>
        <Chips
          values={['Mild', 'Medium', 'Hot']}
          value={d.spice}
          change={(spice) => patch({ spice })}
        />
      </div>
    </div>
  );
}
export function Review({ d, patch, city, go, open, result, live }) {
  return (
    <div className="stack">
      <div className="notice">Screen preview only. No payment or real booking will be made.</div>
      <section className="panel stack">
        <div className="row apart">
          <h3>
            {d.people} {d.people === 1 ? 'person' : 'people'} · {policy.tiers[d.tier].hours} hr
          </h3>
          <h2>{rupees(result.price.totalINR)}</h2>
        </div>
        <p>
          {d.cuisines.join(', ')} · {d.diet}
        </p>
        <div className="row apart">
          <span>
            {result.counted} / {result.dishLimit} counted dishes
          </span>
          <b>~{result.minutes} min</b>
        </div>
        <div className="small muted">
          {live ? 'Price checked by Kukkaro' : 'Offline estimate'} · Minimum visit{' '}
          {result.minimum.hours} hr · Ingredients excluded
        </div>
        {result.pack && <Timing plan={result.plan} sequential={result.sequential} />}
        {result.warnings.map((w) => (
          <div key={w} className="notice">
            {w}
          </div>
        ))}
      </section>
      {[
        [d.pack ? policy.delight.name : d.occasion, d.items.map((i) => i.name).join(', '), 2],
        [
          'Visit details',
          d.address +
            ', ' +
            city +
            ' ' +
            d.pin +
            ' · ' +
            (d.when === 'Now' ? 'Now' : d.date + ' at ' + d.time + ' IST'),
          3,
        ],
        [
          'Kitchen notes',
          [
            kitchenLabel(d),
            d.oven && 'Oven',
            d.cooker && 'Pressure cooker',
            d.mixer && 'Mixer',
            d.spice + ' spice',
            ...d.items
              .filter((x) => d.prepared.includes(x.id))
              .map((x) => x.name + ' prep confirmed'),
            d.allergies,
          ]
            .filter(Boolean)
            .join(' · '),
          3,
        ],
      ].map(([a, b, n]) => (
        <section key={a} className="panel stack">
          <div className="row apart">
            <h3>{a}</h3>
            <button className="link" onClick={() => go(n)}>
              Edit
            </button>
          </div>
          <p>{b}</p>
        </section>
      ))}
      <div className="panel stack">
        <h3>Included in your visit</h3>
        <p>
          {services.join(' · ')}. Service is limited to your booked time. You buy the ingredients.
        </p>
        <h3>Payment method</h3>
        <Chips
          values={['UPI', 'Card', 'Cash']}
          value={d.method}
          change={(method) => patch({ method })}
        />
        <p>
          {d.method === 'Cash'
            ? 'Pay after service.'
            : 'Razorpay test checkout will be added in Phase 5.'}
        </p>
        <button className="link self" onClick={() => open('Cancellation & refunds')}>
          Cancellation & refunds
        </button>
      </div>
    </div>
  );
}
export function Visit({ d, open, reset }) {
  const [tab, setTab] = useState('Chat'),
    [lines, setLines] = useState(['Cooking oil', 'Salt']),
    [done, setDone] = useState([]),
    [text, setText] = useState(''),
    [messages, setMessages] = useState([]),
    [score, rate] = useState(0);
  const [status, setStatus] = useState('Assigned');
  const [request, setRequest] = useState('Pending'),
    [alternative, setAlternative] = useState(''),
    [editing, setEditing] = useState(null);
  const clear = () => {
    setText('');
    setEditing(null);
  };
  function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    if (tab === 'Chat') setMessages([...messages, text]);
    else {
      const value = text.trim();
      if (lines.includes(value) && value !== editing) return;
      setLines(editing ? lines.map((x) => (x === editing ? value : x)) : [...lines, value]);
      setDone(done.filter((x) => x !== editing));
      setEditing(null);
    }
    setText('');
  }
  return (
    <main className="wrap desk stack">
      <div className="row apart">
        <h1>Your cook is assigned</h1>
        <button className="sos" onClick={() => open('SOS')}>
          SOS
        </button>
      </div>
      <div className="notice">
        Sample visit only. No chef has been contacted. Messages, ingredients, time and ratings are
        previews.
      </div>
      <div className="split">
        <div className="panel stack">
          <Person sub="★ 4.9 · Verified sample cook" />
          <div className="row apart">
            <b>{status}</b>
            <p>{d.when === 'Now' ? 'Sample ETA · 25 min' : d.date + ' · ' + d.time + ' IST'}</p>
          </div>
          <p>
            {d.items.map((i) => i.name).join(', ')} · {d.people} people
          </p>
          <Chips
            values={['Assigned', 'En route', 'Cooking', 'Finished']}
            value={status}
            change={setStatus}
          />
          <div className="notice">
            {status === 'Finished' ? 'End OTP · 5821' : 'Start OTP · 4107'}
            <br />
            Sample codes only
          </div>
          {status === 'Cooking' && (
            <div className="stack">
              <b>Extra time request</b>
              <p>
                {policy.extraTime.minutes} more minutes for {rupees(policy.extraTime.rupees)}.
                Sample only.
              </p>
              <Chips
                values={['Pending', 'Approve', 'Decline']}
                value={request}
                change={setRequest}
              />
            </div>
          )}
          {status === 'Finished' && (
            <>
              <b>Rate your experience</b>
              <div className="row">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} aria-label={n + ' stars'} onClick={() => rate(n)}>
                    <Star color="#e99525" fill={score >= n ? '#e99525' : 'none'} />
                  </button>
                ))}
              </div>
            </>
          )}
          <button className="link self" onClick={() => open('Contact support')}>
            Contact support
          </button>
        </div>
        <div className="panel stack">
          <Chips
            values={['Chat', 'Ingredients']}
            value={tab}
            change={(v) => {
              setTab(v);
              clear();
            }}
          />
          {tab === 'Chat' ? (
            <>
              <div className="bubble">
                Hi! I’m Anita, your cook. Can we check what you already have in your kitchen?
              </div>
              {messages.map((m, i) => (
                <div className="bubble mine" key={i}>
                  {m}
                </div>
              ))}
            </>
          ) : (
            <>
              <p>Sample list for {d.people}. Quantities will come from recipes in Phase 4.</p>
              {lines.map((item, i) => (
                <div className="row apart" key={item}>
                  <CheckRow
                    checked={done.includes(item)}
                    change={() => setDone(toggle(done, item))}
                  >
                    {item}
                  </CheckRow>
                  <button
                    aria-label={'Edit ' + item}
                    onClick={() => {
                      setText(item);
                      setEditing(item);
                    }}
                  >
                    <Pencil size={16} />
                  </button>
                </div>
              ))}
            </>
          )}
          {editing && (
            <button className="link self" onClick={clear}>
              Cancel edit
            </button>
          )}
          <form className="row compose" onSubmit={send}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={tab === 'Chat' ? 'Type a demo message' : 'Add an ingredient'}
              aria-label={tab === 'Chat' ? 'Message' : 'Ingredient'}
            />
            <button aria-label="Add">
              <Send size={18} />
            </button>
          </form>
        </div>
      </div>
      <div className="row apart">
        <button className="outline" onClick={reset}>
          Plan another meal
        </button>
        <button className="link" onClick={() => setAlternative('No cook available')}>
          Preview unavailable slot
        </button>
      </div>
      {alternative && (
        <Modal title={alternative} close={() => setAlternative('')}>
          <div className="stack">
            {alternative === 'No cook available' ? (
              <>
                <p>
                  No one accepted this sample request. Choose a later visit or request a refund for
                  a prepaid booking.
                </p>
                <Action onClick={() => setAlternative('Later visit selected')}>
                  Try the next slot
                </Action>
                <button
                  className="outline"
                  onClick={() =>
                    setAlternative(
                      d.method === 'Cash' ? 'No payment collected' : 'Refund requested',
                    )
                  }
                >
                  {d.method === 'Cash' ? 'Cancel cash visit' : 'Request refund'}
                </button>
              </>
            ) : (
              <>
                <p>Preview only. No booking or payment was changed.</p>
                <button className="outline" onClick={() => setAlternative('')}>
                  Return to preview
                </button>
              </>
            )}
          </div>
        </Modal>
      )}
    </main>
  );
}
