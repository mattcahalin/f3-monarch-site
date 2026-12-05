"""Monte Carlo simulation of Burpee Timebomb (burpee-timebomb.html).

Runs games on a simulated clock (no real waiting), many games in parallel, and
reports how much work each PAX does. Game data (fuse ranges, counts, exercise
lists) is read straight from the HTML so it stays in sync with the game.

Usage:
  python tools/burpee_timebomb_sim.py --pax 10 --minutes 35 --fuse short --sims 100
"""
import argparse
import csv
import json
import os
import random
import re
import statistics as st
from collections import defaultdict
from multiprocessing import Pool

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.join(HERE, '..', 'burpee-timebomb.html')

# ---------- assumptions (seconds), tune here ----------
SEC_PER_REP = defaultdict(lambda: 2.0, {   # F3 4-count exercises ~2s per rep
    'Burpees': 4.0, 'Side Straddle Hops': 1.5, 'Smurf Jacks': 2.5, 'Plankorama': 3.0,
    'Carolina Dry Docks': 2.5, 'Hand-Release Merkins': 3.0, 'Peter Parkers': 2.5,
    'Imperial Stormtroopers': 2.5, 'Thrusters': 2.5, 'Overhead Press': 2.0, 'Curls': 2.0, 'Rows': 2.0,
})
HANDOFF = 1.0          # passing the phone, no reps
BOOM_OVERHEAD = 5.4    # 1.4s task roll + reading it out loud
NEXT_ROUND = 5.0       # tap Next Round, unlucky PAX relights
TURNAROUND_YDS = 25    # travel goes out 25 yds and back
# travel -> (seconds for the 50 yd round trip, reps counted, rep name)
TRAVEL = {
    'Bear Crawls':        (55, 0,  None),
    'Lunge Walks':        (75, 50, 'Lunges'),
    'Murder Bunnies':     (65, 40, 'Murder Bunnies'),
    'Farmer Carry':       (35, 0,  None),
    'Rifle Carry':        (35, 0,  None),
    'Burpee Broad Jumps': (150, 30, 'Burpees'),   # ~5 ft per jump, ~5s each
}


def load_game():
    html = open(GAME, encoding='utf-8').read()

    def arr(name):
        m = re.search(rf'const {name} = \[(.*?)\];', html, re.S)
        return re.findall(r"'([^']+)'", m.group(1))
    fuses = {k: (float(a), float(b)) for k, a, b in
             re.findall(r'(\w+): \[(\d+), (\d+)\]', re.search(r'const FUSES = \{(.*?)\};', html).group(1))}
    counts = [int(x) for x in re.search(r'const COUNTS = \[(.*?)\]', html).group(1).split(',')]
    burpee_odds = float(re.search(r'Math.random\(\) < ([\d.]+) \? \'Burpees\'', html).group(1))
    return dict(FUSES=fuses, COUNTS=counts, EXERCISES=arr('EXERCISES'),
                FUSE_EXERCISES=arr('FUSE_EXERCISES'), TRAVELS=arr('TRAVELS'), BURPEE_ODDS=burpee_odds)


def simulate(args):
    seed, cfg, g = args
    rng = random.Random(seed)
    n, end = cfg['pax'], cfg['minutes'] * 60.0
    pick = rng.choice
    pick_ex = lambda arr: 'Burpees' if rng.random() < g['BURPEE_ODDS'] else pick(arr)
    lo, hi = g['FUSES'][cfg['fuse']]
    last = {}                       # game never repeats these back-to-back

    def fresh(slot, draw):
        x = draw()
        while cfg['no_repeat'] and x == last.get(slot):
            x = draw()
        last[slot] = x
        return x

    pax = [dict(reps=defaultdict(float), work=0.0, booms=0, solo=0, travel_yds=0.0) for _ in range(n)]
    t, rnd, starter = 0.0, 0, 0
    tally = defaultdict(int)
    log = []                       # one entry per completed round

    def do(p, ex, secs):           # AMRAP `ex` for `secs`
        pax[p]['reps'][ex] += secs / SEC_PER_REP[ex]
        pax[p]['work'] += secs

    def clip(secs):                # time left before the workout ends
        return max(0.0, min(secs, end - t))

    while t < end:
        rnd += 1
        # --- fuse burns: everyone AMRAPs the fuse exercise, holder does 2 reps then passes ---
        dur = lo + rng.random() * (hi - lo)
        fex = fresh('fuse', lambda: pick_ex(g['FUSE_EXERCISES'])) if cfg['fuse_ex'] else 'Burpees'
        cycle = 2 * SEC_PER_REP[fex] + HANDOFF
        live = clip(dur)
        passes = int(live // cycle)
        holder = (starter + passes) % n
        handoff_secs = [0.0] * n
        for k in range(passes):     # giver and receiver both stop for the handoff
            handoff_secs[(starter + k) % n] += HANDOFF
            handoff_secs[(starter + k + 1) % n] += HANDOFF
        for p in range(n):
            do(p, fex, max(0.0, live - handoff_secs[p]))
        t += live
        if t >= end:
            break
        pax[holder]['booms'] += 1
        t += clip(BOOM_OVERHEAD)
        if t >= end:
            break

        # --- boom task ---
        cat = pick(cfg['cats'])
        tally[cat] += 1
        entry = dict(fuse_ex=fex, cat=cat)
        log.append(entry)
        if cat == 'group':
            c = pick(g['COUNTS'])
            entry['n'] = c
            secs = clip(c * SEC_PER_REP['Burpees'])
            for p in range(n):
                do(p, 'Burpees', secs)
        elif cat == 'solo':
            c, ex = pick(g['COUNTS']), fresh('solo', lambda: pick_ex(g['EXERCISES']))
            entry.update(n=c, ex=ex)
            secs = clip(c * SEC_PER_REP['Burpees'])
            pax[holder]['solo'] += 1
            for p in range(n):
                do(p, 'Burpees' if p == holder else ex, secs)
        else:
            tr = fresh('travel', lambda: pick(g['TRAVELS']))
            entry['travel'] = tr
            full, reps, rep_name = TRAVEL[tr]
            secs = clip(full)
            frac = secs / full
            for p in range(n):
                pax[p]['work'] += secs
                pax[p]['travel_yds'] += 2 * TURNAROUND_YDS * frac
                if rep_name:
                    pax[p]['reps'][rep_name] += reps * frac
        t += secs
        if t >= end:
            break
        t += clip(NEXT_ROUND)
        starter = holder            # unlucky PAX lights the next fuse

    out = []
    for i, p in enumerate(pax):
        burpees = p['reps'].get('Burpees', 0.0)
        out.append(dict(sim=seed, pax=i + 1, total_reps=round(sum(p['reps'].values())),
                        burpees=round(burpees), other_reps=round(sum(p['reps'].values()) - burpees),
                        work_min=round(p['work'] / 60, 2), travel_yds=round(p['travel_yds']),
                        booms_held=p['booms'], solo_tasks=p['solo']))
    return dict(seed=seed, rounds=rnd, tally=dict(tally), log=log, pax=out)


def pct(xs, q):
    xs = sorted(xs)
    return xs[min(len(xs) - 1, int(q * (len(xs) - 1) + 0.5))]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--pax', type=int, default=10)
    ap.add_argument('--minutes', type=float, default=35)
    ap.add_argument('--fuse', default='short', choices=['short', 'medium', 'long'])
    ap.add_argument('--sims', type=int, default=100)
    ap.add_argument('--cats', default='group,solo,travel')
    ap.add_argument('--no-fuse-ex', action='store_true')
    ap.add_argument('--allow-repeats', action='store_true', help='old behavior: picks can repeat back-to-back')
    ap.add_argument('--out', default=os.path.join(HERE, 'sim-output'))
    a = ap.parse_args()
    cfg = dict(pax=a.pax, minutes=a.minutes, fuse=a.fuse, cats=a.cats.split(','), fuse_ex=not a.no_fuse_ex, no_repeat=not a.allow_repeats)
    g = load_game()

    with Pool(os.cpu_count()) as pool:
        results = pool.map(simulate, [(s, cfg, g) for s in range(a.sims)])

    os.makedirs(a.out, exist_ok=True)
    rows = [r for res in results for r in res['pax']]
    with open(os.path.join(a.out, 'per_pax.csv'), 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    with open(os.path.join(a.out, 'sims.json'), 'w') as f:
        json.dump(dict(config=cfg, results=results), f)

    print(f"{a.sims} sims x {a.pax} PAX, {a.minutes:g} min, {a.fuse} fuse, {os.cpu_count()} workers")
    rounds = [r['rounds'] for r in results]
    print(f"Rounds per game: mean {st.mean(rounds):.1f}, range {min(rounds)}-{max(rounds)}")
    tot = defaultdict(int)
    for r in results:
        for k, v in r['tally'].items():
            tot[k] += v
    print('Boom tasks per game:', ', '.join(f"{k} {v / a.sims:.1f}" for k, v in tot.items()))
    print()
    print(f"{'per PAX (all 1000 PAX-games)':32}{'mean':>8}{'p10':>8}{'p50':>8}{'p90':>8}{'min':>8}{'max':>8}")
    for key in ['total_reps', 'burpees', 'other_reps', 'work_min', 'travel_yds', 'booms_held', 'solo_tasks']:
        xs = [r[key] for r in rows]
        print(f"{key:32}{st.mean(xs):8.1f}{pct(xs, .1):8}{pct(xs, .5):8}{pct(xs, .9):8}{min(xs):8}{max(xs):8}")
    print()
    spread_b = [max(p['burpees'] for p in r['pax']) - min(p['burpees'] for p in r['pax']) for r in results]
    spread_t = [max(p['total_reps'] for p in r['pax']) - min(p['total_reps'] for p in r['pax']) for r in results]
    print(f"Within one game, most minus least burpees: mean {st.mean(spread_b):.1f}, max {max(spread_b)}")
    print(f"Within one game, most minus least total reps: mean {st.mean(spread_t):.1f}, max {max(spread_t)}")
    print()
    print('By circle position (mean over sims):')
    print(f"{'pax':>4}{'total':>8}{'burpees':>9}{'booms':>7}{'solo':>6}")
    for i in range(a.pax):
        ps = [r['pax'][i] for r in results]
        print(f"{i + 1:4}{st.mean(p['total_reps'] for p in ps):8.1f}{st.mean(p['burpees'] for p in ps):9.1f}"
              f"{st.mean(p['booms_held'] for p in ps):7.2f}{st.mean(p['solo_tasks'] for p in ps):6.2f}")
    print(f"\nWrote {a.out}")


if __name__ == '__main__':
    main()
