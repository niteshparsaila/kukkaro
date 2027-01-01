import { useState } from 'react';
import {
  Check,
  PartyPopper,
  Sun,
  Sparkles,
  CakeSlice,
  GlassWater,
  CalendarHeart,
  Minus,
  Plus,
  Search,
  Pencil,
  Star,
  Send,
  MapPin,
} from 'lucide-react';
import { policy, rupees } from '../shared/policy.mjs';
import { catalogue, occasions, services } from '../shared/catalogue.mjs';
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
function Counter({ value, set, min = 1 }) {
  return (
    <div className="counter">
      <button disabled={value <= min} aria-label="Decrease" onClick={() => set(value - 1)}>
        <Minus size={17} />
      </button>
      <strong>{value}</strong>
      <button aria-label="Increase" onClick={() => set(value + 1)}>
        <Plus size={17} />
      </button>
    </div>
  );
}
export function MenuStep({ d, patch, open }) {
  const [search, setSearch] = useState(''),
    [filter, setFilter] = useState('All dishes');
  const samples = {
    'North Indian': [
      ['paneer-butter-masala', 'roti'],
      ['butter-chicken', 'roti'],
    ],
    'South Indian': [
      ['upma', 'chutney'],
      ['chettinad-chicken', 'steamed-rice'],
    ],
    Chinese: [
      ['hakka-noodles', 'crispy-corn'],
      ['chilli-chicken', 'steamed-rice'],
    ],
    Korean: [
      ['kimbap', 'korean-corn-cheese'],
      ['korean-fried-chicken', 'steamed-rice'],
    ],
    Nepalese: [
      ['momo', 'chutney'],
      ['choila', 'steamed-rice'],
    ],
  };
  const choices = catalogue
    .filter((x) => x.cuisines.some((c) => d.cuisines.includes(c)))
    .flatMap((x) =>
      x.variants
        .filter((v) => v.diet === 'veg' || d.diet === 'Non-veg')
        .map((v) => ({
          id: x.key + '.' + v.diet,
          key: x.key,
          diet: v.diet,
          name:
            x.name + (x.variants.length > 1 ? (v.diet === 'veg' ? ' (veg)' : ' (non-veg)') : ''),
          aliases: x.aliases,
          cuisines: x.cuisines,
          common: x.common,
          prep: v.prep.length > 0,
        })),
    );
  const shown = choices.filter(
    (x) =>
      (filter === 'All dishes' || (filter === 'Sides' ? x.common : x.cuisines.includes(filter))) &&
      [x.name, ...x.aliases].join(' ').toLowerCase().includes(search.toLowerCase()),
  );
  const sample =
    samples[d.cuisines[0]]?.[d.diet === 'Veg' ? 0 : 1]
      .map((key) => choices.find((x) => x.key === key))
      .filter(Boolean) || [];
  function pick(item) {
    patch({
      items: d.items.some((x) => x.id === item.id)
        ? d.items.filter((x) => x.id !== item.id)
        : [...d.items, item],
      prepared: false,
    });
  }
  return (
    <div className="stack">
      <div className="two">
        {['Veg', 'Non-veg'].map((label) => (
          <button
            key={label}
            className="diet"
            aria-pressed={d.diet === label}
            onClick={() =>
              patch({
                diet: label,
                items: d.items.filter((x) => label === 'Non-veg' || x.diet === 'veg'),
                prepared: false,
              })
            }
          >
            <span className={'mark ' + (label === 'Veg' ? '' : 'meat')} />
            {label}
          </button>
        ))}
      </div>
      {d.diet && (
        <>
          <div className="row apart">
            <h3>How many people?</h3>
            <Counter value={d.people} set={(people) => patch({ people })} />
          </div>
          <div className="row apart">
            <h3>Cooking duration</h3>
            <button className="link" onClick={() => open('Prices & limits')}>
              View limits
            </button>
          </div>
          <div className="tiers">
            {policy.tiers.map((t, i) => (
              <button aria-pressed={i === d.tier} key={t.hours} onClick={() => patch({ tier: i })}>
                <b>{t.hours} hr</b>
                {rupees(t.rupees)}
              </button>
            ))}
          </div>
          <div className="notice">
            Menu preview · Up to {policy.tiers[d.tier].people} people and{' '}
            {policy.tiers[d.tier].dishes} counted dishes for this tier. Prep and timing checks will
            come in Phase 2.
          </div>
          <details className="panel">
            <summary>Sample menu for {d.occasion}</summary>
            <div className="stack">
              <p>{sample.map((x) => x.name).join(' + ')}</p>
              <p className="small">
                Layout example for {d.cuisines[0]}. Suggestions tailored to group size and time come
                in Phase 2.
              </p>
              <button
                className="outline self"
                onClick={() =>
                  patch({
                    items: [
                      ...d.items,
                      ...sample.filter((x) => !d.items.some((a) => a.id === x.id)),
                    ],
                    prepared: false,
                  })
                }
              >
                Add sample dishes
              </button>
            </div>
          </details>
          <div className="row apart">
            <h3>Your dishes ({d.items.length})</h3>
            {d.items.length > 0 && (
              <button className="link" onClick={() => patch({ items: [], prepared: false })}>
                Clear
              </button>
            )}
          </div>
          {d.items.length > 0 && (
            <div className="tags">
              {d.items.map((x) => (
                <button key={x.id} onClick={() => pick(x)}>
                  {x.name} ×
                </button>
              ))}
            </div>
          )}
          <label className="search">
            <Search size={19} />
            <input
              type="search"
              aria-label="Search dishes"
              placeholder="Search dishes"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <Chips
            values={['All dishes', ...d.cuisines, 'Sides']}
            value={filter}
            change={setFilter}
          />
          <div className="dishgrid">
            {shown.map((x) => {
              const selected = d.items.some((i) => i.id === x.id);
              return (
                <button className="dish" aria-pressed={selected} key={x.id} onClick={() => pick(x)}>
                  <span className={'mark ' + (x.diet === 'veg' ? '' : 'meat')} />
                  <span>
                    {x.name}
                    {x.prep && <small>Advance prep</small>}
                  </span>
                  {selected ? <Check size={17} /> : <Plus size={17} />}
                </button>
              );
            })}
          </div>
          {!shown.length && <p>No dishes found. Try a different filter or spelling.</p>}
        </>
      )}
    </div>
  );
}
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
export function Details({ d, patch, city, open, user, login }) {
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
  const ready = d.items.filter((i) => i.prep);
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
          <div className="notice">
            <strong>Advance preparation</strong>
            <p>{ready.map((i) => i.name).join(', ')}</p>
            <CheckRow checked={d.prepared} change={(prepared) => patch({ prepared })}>
              The soaking, fermentation or marination is already done.
            </CheckRow>
          </div>
        )}
      </div>
      <div className="panel stack">
        <h3>Kitchen equipment</h3>
        <div className="row apart">
          Working burners
          <Counter min={0} value={d.burners} set={(burners) => patch({ burners })} />
        </div>
        {Object.entries({ oven: 'Oven', cooker: 'Pressure cooker', mixer: 'Mixer' }).map(
          ([key, label]) => (
            <CheckRow key={key} checked={d[key]} change={(v) => patch({ [key]: v })}>
              {label}
            </CheckRow>
          ),
        )}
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
export function Review({ d, patch, city, go, open }) {
  return (
    <div className="stack">
      <div className="notice">Screen preview only. No payment or real booking will be made.</div>
      <section className="panel stack">
        <div className="row apart">
          <h3>
            {d.people} {d.people === 1 ? 'person' : 'people'} · {policy.tiers[d.tier].hours} hr
          </h3>
          <h2>{rupees(policy.tiers[d.tier].rupees)}</h2>
        </div>
        <p>
          {d.cuisines.join(', ')} · {d.diet}
        </p>
      </section>
      {[
        [d.occasion, d.items.map((i) => i.name).join(', '), 2],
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
            d.burners + (d.burners === 1 ? ' burner' : ' burners'),
            d.oven && 'Oven',
            d.cooker && 'Pressure cooker',
            d.mixer && 'Mixer',
            d.spice + ' spice',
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
