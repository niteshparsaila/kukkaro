import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock3,
  Flame,
  Zap,
  ChevronDown,
  Info,
  ArrowRight,
} from 'lucide-react';
import { policy, rupees } from '../shared/policy.mjs';
import { byId, visitLimits } from '../shared/planner.mjs';
import { delightIndex, delightTier, delightMain, heatSources } from '../shared/delight.mjs';
import { Action, CheckRow, Modal } from './ui';

const pack = policy.delight;
const max = policy.cooktop.displayThrough;
function zoneLabel(n) {
  return n >= max ? max + '+' : String(n);
}
export function kitchenLabel(d) {
  const { gas, induction } = heatSources(d);
  return (
    zoneLabel(gas) +
    ' gas burner' +
    (gas === 1 ? '' : 's') +
    ' · ' +
    zoneLabel(induction) +
    ' induction zone' +
    (induction === 1 ? '' : 's')
  );
}
export function CookingZones({ d, patch }) {
  return (
    <div className="cooktop">
      {[
        ['gasBurners', 'Gas stove burners', Flame],
        ['inductionZones', 'Electric induction zones', Zap],
      ].map(([key, title, Icon]) => (
        <div key={key} className="surface">
          <strong>
            <Icon size={16} />
            {title}
          </strong>
          <div className="zoneChoices" role="group" aria-label={title}>
            {Array.from({ length: max + 1 }, (_, n) => (
              <button
                key={n}
                type="button"
                aria-pressed={d[key] === n}
                onClick={() => patch({ [key]: n })}
              >
                {zoneLabel(n)}
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="small">
        {d.inductionZones
          ? 'Count only induction zones with compatible pans.'
          : 'Select 0 for any type you don’t have.'}
      </p>
    </div>
  );
}

export function Timing({ plan, sequential }) {
  if (!plan) return null;
  const duration = delightTier.hours * 60;
  return (
    <details className="cookPlan">
      <summary>
        <Clock3 size={17} />
        <span>How it fits in an hour</span>
        <ChevronDown size={16} />
      </summary>
      <p className="small">
        One cook uses two cooking zones. Rice simmers while the cook kneads dough and makes the
        salad. Rotis cook on the second zone once the rice is done.
      </p>
      <div className="timeline">
        {plan.tasks.map((task) => (
          <div className="task" key={task.name}>
            <span>{task.name}</span>
            <div className="lane" aria-hidden="true">
              <i
                className={'lane' + (task.zone || 0)}
                style={{
                  left: (100 * task.start) / duration + '%',
                  width: (100 * (task.end - task.start)) / duration + '%',
                }}
              />
            </div>
            <span>
              {task.start}–{task.end} min
            </span>
          </div>
        ))}
      </div>
      <p className="small">
        Estimated time · {sequential} min cooking separately, {plan.minutes} min with overlap,
        serving and cleanup.
      </p>
    </details>
  );
}

export function PackFit({ d, patch, go }) {
  const fit = visitLimits(d);
  const regularTier = fit.upgrade;
  return (
    <div className={'packFit ' + (fit.ok ? 'ready' : 'issue')} role="status">
      {fit.ok ? (
        <>
          <div className="row">
            <CheckCircle2 size={18} />
            <b>Fits in 1 hr · about {fit.minutes} min</b>
          </div>

          <Timing plan={fit.plan} sequential={fit.sequential} />
        </>
      ) : (
        <>
          <b>Check your setup</b>
          {fit.errors.map((e) => (
            <div key={e}>{e}</div>
          ))}
          {regularTier && (
            <button
              className="link"
              onClick={() => patch({ pack: null, tier: policy.tiers.indexOf(regularTier) })}
            >
              Use regular menu · {regularTier.hours} hr · {rupees(regularTier.rupees)}{' '}
              <ArrowRight size={15} />
            </button>
          )}
          {go && (
            <button className="link" onClick={() => go(2)}>
              Edit pack
            </button>
          )}
        </>
      )}
    </div>
  );
}

export function Delight({ d, patch, showRecipe }) {
  const [pending, setPending] = useState(null);
  const active = d.pack === pack.id;
  const selected = active ? delightMain(d.items, d.diet) : null;
  const tooMany = d.people > delightTier.people;
  const mains = pack.mains[d.diet].map(byId);
  const addCuisine = !d.cuisines.includes(pack.cuisine);
  const sides = pack.sides.map(byId);
  function add(main) {
    patch({
      items: [main, ...sides],
      tier: delightIndex,
      pack: pack.id,
      cuisines: addCuisine ? [...d.cuisines, pack.cuisine] : d.cuisines,
    });
    setPending(null);
  }
  function choose(main) {
    if (!active && d.items.length) setPending(main);
    else add(main);
  }
  return (
    <section className={'delight' + (active ? ' added' : '')} id="delight" aria-label={pack.name}>
      <div className="delightHead">
        <span aria-hidden="true" className="picture">
          <span style={{ backgroundPosition: d.diet === 'Veg' ? 'center top' : 'center bottom' }} />
        </span>
        <div>
          <div className="packRate">
            {rupees(delightTier.rupees)} <span>· Up to {delightTier.people} people</span>
          </div>
          <h2>{pack.name}</h2>
          <p>One main with steamed rice, roti and salad</p>
        </div>
      </div>
      <div className="delightBody">
        {tooMany && !active ? (
          <p className="small">
            For {d.people} people, use the regular menus below. This pack serves up to{' '}
            {delightTier.people}.
          </p>
        ) : (
          <>
            <fieldset>
              <legend>
                {d.diet === 'Veg' ? 'Choose one paneer curry' : 'Choose one main'}
                {!active && ' to add the pack'}
              </legend>
              <div className="packChoices">
                {mains.map((item, i) => (
                  <label key={item.id} className="packChoice">
                    <input
                      type="radio"
                      name="delight-main"
                      checked={selected?.id === item.id}
                      onChange={() => choose(item)}
                    />
                    <span>{item.name}</span>
                    {i < mains.length - 1 && <i aria-hidden="true">/</i>}
                  </label>
                ))}
              </div>
            </fieldset>
            {!active && (
              <p className="small">
                Needs {pack.zones} gas or induction zones in total.
                {d.diet === 'Non-veg' ? ' Mutton needs a pressure cooker.' : ''}
                {addCuisine ? ' Selecting this pack adds North Indian cuisine.' : ''}
              </p>
            )}
            {active && (
              <>
                <div className="packSelected row apart">
                  <strong className="row">
                    <Check size={16} />
                    Pack added
                  </strong>
                  <button className="link" onClick={() => patch({ pack: null, items: [] })}>
                    Remove pack
                  </button>
                </div>
                <div className="packList">
                  {d.items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => showRecipe(item)}
                      aria-label={'Ingredients and tools for ' + item.name}
                    >
                      {item.name}
                      <Info size={14} />
                    </button>
                  ))}
                </div>
                <CookingZones d={d} patch={patch} />
                {selected?.equipment.includes('pressure cooker') && (
                  <CheckRow checked={d.cooker} change={(cooker) => patch({ cooker })}>
                    I have a pressure cooker
                  </CheckRow>
                )}
                <PackFit d={d} patch={patch} />
                <button className="link self" onClick={() => patch({ pack: null })}>
                  Customise as a regular menu <ArrowRight size={15} />
                </button>
              </>
            )}
          </>
        )}
      </div>
      {pending && (
        <Modal title="Replace your menu?" close={() => setPending(null)}>
          <div className="stack">
            <p>
              The {rupees(delightTier.rupees)} pack switches your visit to one hour and replaces
              your current selections with {pending.name}, steamed rice, roti and salad.
            </p>
            <Action onClick={() => add(pending)}>Use Delight pack</Action>
            <button className="link" onClick={() => setPending(null)}>
              Keep my menu
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
