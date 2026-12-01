import { tr } from '../../i18n/i18n';
import { useState, type Dispatch } from 'react';
import type { GameState } from '../../types/game';
import type { ProvinceId } from '../../types/province';
import type { Tactic } from '../../types/military';
import type { GameAction } from '../../engine/GameEngine';
import { checkAttack, estimateBattle, isImportantBattle } from '../../engine/CombatManager';
import { MILITARY, TACTICS } from '../../data/military/militaryRules';
import { PROVINCE_TYPES } from '../../data/provinces/provinceTypes';
import { Modal } from '../common/Modal';
import { RealmCrest } from '../common/RealmCrest';
import { OddsBar } from './OddsBar';

const CHOICES: Tactic[] = ['aggressive', 'defensive', 'flanking', 'retreat'];

interface Props {
  state: GameState;
  provinceId: ProvinceId;
  dispatch: Dispatch<GameAction>;
  onClose: () => void;
  onResolved: () => void;
}

/**
 * Prepare an attack (user's "Yürüş" reference design): commit troops, read both strengths and the odds,
 * choose a tactic for important battles. All numbers come from the combat engine.
 */
export function AttackDialog({ state, provinceId, dispatch, onClose, onResolved }: Props) {
  const player = state.kingdoms[state.playerKingdomId]!;
  const p = state.provinces[provinceId]!;
  const owner = state.kingdoms[p.ownerId]!;
  const max = player.resources.military;
  const [committed, setCommitted] = useState(Math.max(1, max));
  const important = isImportantBattle(state, player.id, provinceId, committed);
  const [tactic, setTactic] = useState<Tactic>('aggressive');
  const chosen: Tactic = important ? tactic : 'balanced';
  const check = checkAttack(state, player.id, provinceId, committed);
  const est = estimateBattle(state, player.id, provinceId, committed, chosen);
  const siege = check.ok && check.startsSiege;
  const fill = max > 1 ? ((committed - 1) / (max - 1)) * 100 : 100;

  const confirm = () => {
    if (!check.ok) return;
    dispatch({ type: 'ATTACK', provinceId, committed, tactic: chosen });
    onResolved();
  };

  return (
    <Modal
      className="march"
      adornment={<RealmCrest kingdom={owner} kind="banner" className="march__banner" decorative />}
      title={`March on ${tr(p.name)}`}
      subtitle={`${tr(PROVINCE_TYPES[p.type].label)} held by ${tr(owner.name)}`}
      onClose={onClose}
      footer={
        <>
          <span className="march__rule" aria-hidden>
            <i>◇</i>
          </span>
          <div className="march__btns">
            <button className="march__cancel" onClick={onClose}>
              {tr('Cancel')}
            </button>
            <button className="march__go" disabled={!check.ok} onClick={confirm}>
              <img src="/ui/march-btn-swords.png" alt="" aria-hidden />
              {tr(siege && chosen !== 'retreat' ? 'Begin siege' : 'Attack')}
            </button>
          </div>
        </>
      }
    >
      <div className="march__card march__troops">
        <img className="march__ico" src="/ui/march-troops.png" alt="" aria-hidden />
        <label htmlFor="march-troops">
          <span>{tr('Commit troops:').replace(/:\s*$/, '')}</span>
          <b>
            {committed} / {max}
          </b>
        </label>
        <input
          id="march-troops"
          type="range"
          min={1}
          max={Math.max(1, max)}
          value={committed}
          disabled={max < 1}
          style={{ ['--fill' as string]: `${fill}%` }}
          onChange={(e) => setCommitted(Number(e.target.value))}
        />
      </div>

      <div className="march__card march__def">
        <img className="march__ico" src="/ui/march-swords.png" alt="" aria-hidden />
        <span className="march__deflabel">{tr('Defenders')}</span>
        <span className="march__deftext">
          {tr('garrison')} {p.garrison}, {tr('fortification')} {p.fortification}/3,
          <br />
          {tr(`plus part of ${owner.shortName}’s army`)}
        </span>
      </div>

      <div className="march__pair">
        <div className="march__card march__str">
          <img className="march__ico" src="/ui/march-shield.png" alt="" aria-hidden />
          <span>{tr('Your strength')}</span>
          <b>{est.attack.toFixed(1)}</b>
        </div>
        <div className="march__card march__str">
          <img className="march__ico" src="/ui/march-swords.png" alt="" aria-hidden />
          <span>{tr('Their strength')}</span>
          <b>{est.defense.toFixed(1)}</b>
        </div>
      </div>

      {siege ? (
        <p className="march__note">
          <img src="/ui/march-info.png" alt="" aria-hidden />
          <span>
            {tr('The walls are too strong to storm at once (fortification')} {MILITARY.siegeFortification}
            {tr('+). Your army will lay siege. Each year the walls fall by one level and the garrison starves, and you may assault at any time.')}
          </span>
        </p>
      ) : (
        <div className="march__card march__odds">
          <OddsBar chance={est.chance} />
        </div>
      )}

      {important ? (
        <fieldset className="march__tactics">
          <legend>
            <span aria-hidden>◇</span>
            {tr('This battle matters. Choose your tactic:')}
            <span aria-hidden>◇</span>
          </legend>
          {CHOICES.map((t) => (
            <label key={t} className={`march__tactic ${tactic === t ? 'is-on' : ''}`}>
              <input type="radio" name="tactic" value={t} checked={tactic === t} onChange={() => setTactic(t)} />
              <img src={`/ui/march-t-${t}.png`} alt="" aria-hidden />
              <span className="march__tname">{tr(TACTICS[t].label)}</span>
              <span className="march__tdesc">{tr(TACTICS[t].description)}</span>
            </label>
          ))}
        </fieldset>
      ) : (
        <p className="march__muted">{tr('A routine engagement: your captains will fight it as a balanced advance.')}</p>
      )}

      {check.ok && check.breaksPeace && (
        <p className="march__warn">
          <img src="/ui/march-laurel.png" alt="" aria-hidden />
          <span>
            {tr('You are at peace with')} {owner.shortName}
            {tr('. Attacking declares war: −')}
            {MILITARY.breakPeaceLegitimacy} {tr('legitimacy and their lasting hostility.')}
          </span>
        </p>
      )}
      {!check.ok && (
        <p className="march__warn">
          <img src="/ui/march-laurel.png" alt="" aria-hidden />
          <span>{tr(check.reason)}</span>
        </p>
      )}
    </Modal>
  );
}
