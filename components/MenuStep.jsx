import { useState } from 'react';
import {
  Minus,
  Plus,
  Info,
  Clock3,
  Search,
  Check,
  X,
  Soup,
  CookingPot,
  Utensils,
  ChevronRight,
} from 'lucide-react';
import { policy, rupees } from '../shared/policy.mjs';
import {
  variants,
  limits,
  visitLimits,
  minutesFor,
  dishLimit,
  maxPeople,
  fitsDiet,
  timeLabel,
} from '../shared/planner.mjs';
import { Delight } from './Delight';
import { suggestions } from '../shared/suggestions.mjs';
import { Chips, Modal, Action } from './ui';

const icons = [Soup, CookingPot, Utensils];
function annotation(x) {
  if (!policy.dishWeights[x.group]) return 'Exempt';
  if (policy.groupCountsOnce.includes(x.group)) return 'Shared bread count';
  return '';
}
function Recipe({ dish, people, selected, close, toggle }) {
  return (
    <Modal title={dish.name} close={close}>
      <div className="stack">
        <div className="row">
          <span className={'mark ' + (dish.diet === 'veg' ? '' : 'meat')} />
          {dish.diet === 'veg' ? 'Veg' : 'Non-veg'} · {minutesFor(dish, people)} min for {people}
          {annotation(dish) && ' · ' + annotation(dish)}
        </div>
        {dish.prep.map((p) => (
          <div key={p.kind} className="notice">
            <b>Before arrival · {timeLabel(p.minutes)}</b>
            <br />
            {p.instructions}
          </div>
        ))}
        <div>
          <h3>Kitchen tools</h3>
          <p className="tools">
            {[
              ...dish.equipment.map((x) => (x === 'burner' ? 'Gas or induction' : x)),
              ...dish.utensils,
            ].join(' · ') || 'Basic utensils'}
          </p>
        </div>
        <div>
          <h3>Ingredients per person</h3>
          <p className="small">Estimated amounts for you to arrange.</p>
          <dl className="portions">
            {dish.ingredients.map((i, n) => (
              <div key={n} className="row apart">
                <dt>{i.name}</dt>
                <dd>
                  {i.quantity} {i.unit}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <Action
          arrow={false}
          onClick={() => {
            close();
            toggle?.(dish);
          }}
        >
          {!toggle ? 'Back to pack' : selected ? 'Remove from menu' : 'Add to menu'}
        </Action>
      </div>
    </Modal>
  );
}

function Ideas({ menus, d, apply }) {
  if (!menus.length) return null;
  return (
    <section className="ideas">
      <h3>Ideas for {d.occasion}</h3>
      <p className="small">
        {d.items.length
          ? 'Choosing a menu replaces your selections. You can edit it below.'
          : 'Choose a menu to customise, or build your own below.'}
      </p>
      <div className="recipes">
        {menus.map(({ title, cuisine, items, minutes }, i) => {
          const Icon = icons[i % icons.length];
          const selected =
            items.length === d.items.length && items.every((x) => d.items.includes(x));
          return (
            <button
              type="button"
              className="idea"
              aria-pressed={selected}
              key={cuisine + title}
              onClick={() => apply(items)}
            >
              <span className="ideaIcon">
                <Icon size={21} />
              </span>
              <span className="ideaText">
                <span className="eyebrow">
                  {cuisine} · {minutes} min
                </span>
                <strong>{title}</strong>

                <span className="muted">{items.map((x) => x.name).join(' · ')}</span>
                {items.some((x) => x.prep.length > 0) && (
                  <span className="advance">
                    <Clock3 size={13} />
                    Advance prep
                  </span>
                )}
              </span>
              <span className="link">
                {selected ? (
                  <>
                    <Check size={15} /> In menu
                  </>
                ) : (
                  <>
                    Use menu
                    <ChevronRight size={15} />
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function MenuStep({ d, patch, open }) {
  const [search, setSearch] = useState(''),
    [filter, setFilter] = useState('All dishes');
  const [blocked, setBlocked] = useState('');
  const [recipe, setRecipe] = useState(null),
    [switching, setSwitching] = useState(false);
  const { minutes, cap, dishes, tier, minimum, upgrade, errors, ok } = visitLimits(d);
  const available = variants.filter(
    (x) => x.cuisines.some((c) => d.cuisines.includes(c)) && fitsDiet(x, d.diet),
  );
  const shown = available.filter(
    (x) =>
      (filter === 'All dishes' || (filter === 'Sides' ? x.common : x.cuisines.includes(filter))) &&
      [x.name, ...x.aliases].join(' ').toLowerCase().includes(search.trim().toLowerCase()),
  );
  const menus = suggestions(d);
  function apply(items) {
    patch({ items });
    setSearch('');
    setFilter('All dishes');
    requestAnimationFrame(() =>
      document.getElementById('my-menu')?.scrollIntoView({ block: 'start' }),
    );
  }
  function toggle(item) {
    const removing = d.items.includes(item);
    const items = removing ? d.items.filter((x) => x.id !== item.id) : [...d.items, item];
    const fit = limits(d.people, items, d.tier);
    // If a longer visit can fit the dish, keep it pending and offer the switch.
    // Leave the existing menu intact if even the longest visit is too short.
    if (!removing && !fit.minimum)
      return setBlocked(
        item.name +
          ' would bring your menu to ' +
          fit.dishes +
          ' counted dishes and ' +
          fit.minutes +
          ' minutes. ' +
          limits(d.people, items, policy.tiers.length - 1).errors.join(' '),
      );
    patch({ items });
  }
  function changeDiet(diet) {
    if (diet === d.diet) return;
    if (d.pack) return patch({ diet, items: [], pack: null });
    if (diet === 'Veg' && d.items.some((x) => x.diet === 'nonveg')) return setSwitching(true);
    patch({ diet });
  }
  return (
    <div className="stack planner">
      <div className="two">
        {['Veg', 'Non-veg'].map((label) => (
          <button
            key={label}
            className="diet"
            aria-pressed={d.diet === label}
            onClick={() => changeDiet(label)}
          >
            <span className={'mark ' + (label === 'Veg' ? '' : 'meat')} />
            {label}
          </button>
        ))}
      </div>
      {blocked && (
        <Modal title="This dish won’t fit" close={() => setBlocked('')}>
          <div className="stack">
            <p>{blocked}</p>
            <Action onClick={() => setBlocked('')} arrow={false}>
              Edit my menu
            </Action>
          </div>
        </Modal>
      )}
      {switching && (
        <Modal title="Switch to Veg?" close={() => setSwitching(false)}>
          <div className="stack">
            <p>
              This removes{' '}
              {d.items
                .filter((x) => x.diet === 'nonveg')
                .map((x) => x.name)
                .join(', ')}
              . Your veg items will stay.
            </p>
            <Action
              arrow={false}
              onClick={() => {
                patch({ diet: 'Veg', items: d.items.filter((x) => x.diet === 'veg') });
                setSwitching(false);
              }}
            >
              Switch to Veg
            </Action>
          </div>
        </Modal>
      )}
      {d.diet && (
        <>
          <div className="row apart">
            <div>
              <h3>How many people?</h3>
              <p className="small">Up to {maxPeople} per visit</p>
            </div>
            <div className="counter">
              <button
                aria-label="Decrease people"
                disabled={d.people <= policy.minPeople}
                onClick={() => patch({ people: d.people - 1 })}
              >
                <Minus size={17} />
              </button>
              <strong>{d.people}</strong>
              <button
                aria-label="Increase people"
                disabled={d.people >= maxPeople}
                onClick={() => patch({ people: d.people + 1 })}
              >
                <Plus size={17} />
              </button>
            </div>
          </div>
          <Delight d={d} patch={patch} showRecipe={setRecipe} />
          {!d.pack && (
            <>
              <div>
                <div className="row apart">
                  <h3>Cooking duration</h3>
                  <button className="link" onClick={() => open('Prices & limits')}>
                    View limits
                  </button>
                </div>
                <div className="tiers">
                  {policy.tiers.map((t, i) => (
                    <button
                      aria-pressed={i === d.tier}
                      key={t.hours}
                      onClick={() => patch({ tier: i })}
                    >
                      <b>{t.hours} hr</b>
                      {rupees(t.rupees)}
                      <small>≤ {t.people} people</small>
                      <small>{dishLimit(t, d.people)} dishes</small>
                    </button>
                  ))}
                </div>
              </div>
              <div className={'fit' + (ok ? '' : ' conflict')} id="menu-fit" aria-live="polite">
                <div className="row apart">
                  <b>
                    {dishes} / {cap} counted dishes
                  </b>
                  <span className="row">
                    <Clock3 size={15} />
                    {minutes} / {tier.hours * 60} min
                  </span>
                </div>
                <div className="track">
                  <div
                    style={{ width: Math.min(100, (minutes / (tier.hours * 60)) * 100) + '%' }}
                  />
                </div>
                {minimum && ok && (
                  <div className="row apart">
                    <span>Minimum visit · {minimum.hours} hr</span>
                    {minimum.hours === tier.hours && d.items.length > 0 && (
                      <button
                        className="link"
                        onClick={() =>
                          document.getElementById('my-menu')?.scrollIntoView({ block: 'start' })
                        }
                      >
                        Edit {d.items.length} {d.items.length === 1 ? 'item' : 'items'}
                      </button>
                    )}
                    {minimum.hours < tier.hours && (
                      <button
                        className="link"
                        onClick={() => patch({ tier: policy.tiers.indexOf(minimum) })}
                      >
                        Use {minimum.hours} hr · {rupees(minimum.rupees)}
                      </button>
                    )}
                  </div>
                )}
                {!ok && <div>{errors.join(' ')}</div>}
                {upgrade && (
                  <button
                    className="link"
                    onClick={() => patch({ tier: policy.tiers.indexOf(upgrade) })}
                  >
                    Switch to {upgrade.hours} hr · {rupees(upgrade.rupees)}{' '}
                    <ChevronRight size={15} />
                  </button>
                )}
              </div>
              <Ideas menus={menus} d={d} apply={apply} />
              <section id="my-menu" className="stack">
                <div>
                  <div className="row apart">
                    <h3>Your dishes ({d.items.length})</h3>
                    {d.items.length > 0 && (
                      <button className="link" onClick={() => patch({ items: [] })}>
                        Clear
                      </button>
                    )}
                  </div>
                  <p className="small">
                    Exempt items still take time. Tap ⓘ for ingredients, equipment and advance prep.
                  </p>
                </div>
                {d.items.length > 0 && (
                  <div className="tags">
                    {d.items.map((x) => (
                      <button key={x.id} aria-label={'Remove ' + x.name} onClick={() => toggle(x)}>
                        {x.name} <X size={14} />
                      </button>
                    ))}
                  </div>
                )}
                <label className="search">
                  <Search size={19} />
                  <input
                    type="search"
                    aria-label="Search dishes"
                    placeholder={'Search ' + available.length + ' dishes'}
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
                    const selected = d.items.includes(x);
                    return (
                      <div className="entry" key={x.id}>
                        <button
                          type="button"
                          className="dish"
                          aria-pressed={selected}
                          onClick={() => toggle(x)}
                        >
                          <span className={'mark ' + (x.diet === 'veg' ? '' : 'meat')} />
                          <span>
                            <span>{x.name}</span>
                            <small>
                              {[
                                minutesFor(x, d.people) + ' min',
                                annotation(x),
                                x.prep.length ? 'Advance prep' : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </small>
                          </span>
                          {selected ? <Check size={18} /> : <Plus size={18} />}
                        </button>
                        <button
                          className="info"
                          aria-label={'Ingredients and tools for ' + x.name}
                          onClick={() => setRecipe(x)}
                        >
                          <Info size={18} />
                        </button>
                      </div>
                    );
                  })}
                </div>
                {!shown.length && (
                  <div className="notice">
                    No dishes match.{' '}
                    <button
                      className="link"
                      onClick={() => {
                        setSearch('');
                        setFilter('All dishes');
                      }}
                    >
                      Clear filters
                    </button>
                  </div>
                )}
                <p className="small">
                  Cooking times and per-person portions are planning estimates. Advance prep is done
                  before the visit.
                </p>
              </section>
            </>
          )}
          {recipe && (
            <Recipe
              dish={recipe}
              people={d.people}
              selected={d.items.includes(recipe)}
              close={() => setRecipe(null)}
              toggle={d.pack ? null : toggle}
            />
          )}
        </>
      )}
    </div>
  );
}
