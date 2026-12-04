#!/usr/bin/env python3
"""Reproducible v5 examples, including engineer suggestions computed from the model rule."""
# Task: tasks/done/33-race-engineer-clarify-model-v7.md
# Inputs: output/race-engineer/model-spec-v6.md, output/race-engineer/params-v3.json
import json, math, random
from pathlib import Path

P = json.loads((Path(__file__).parent / 'params-v3.json').read_text())

def deg(c, age):
    x=P['compounds'][c]
    return x['wear_s_per_age_lap']*max(age-1,0)+x['cliff_extra_s_per_lap_squared']*max(age-x['cliff_lap'],0)**2

def race(stints, seed=20261203, grid_pos=4, incidents=False):
    # stints is [(compound, laps), ...], sum exactly race_laps. Stops at end of each stint.
    rng=random.Random(seed); cum=grid_pos*P['grid_gap_s_per_slot']; age=0; lap=0
    rows=[]
    for si,(compound,length) in enumerate(stints):
        for _ in range(length):
            lap+=1; age+=1
            fuel=max(0,P['fuel_start_kg']-(lap-1)*P['fuel_burn_kg_per_lap'])
            stop=(lap in [sum(x[1] for x in stints[:j+1]) for j in range(len(stints)-1)])
            pit=P['pit_loss_s'] if stop else 0
            t=P['base_lap_s']+P['compounds'][compound]['pace_offset_s']+deg(compound,age)+fuel*P['fuel_effect_s_per_kg']+rng.uniform(-P['lap_noise_range_s'],P['lap_noise_range_s'])+pit
            cum+=t
            rows.append((lap,compound,age,fuel,deg(compound,age),pit,t,cum))
        age=0
    return cum, rows

def strategy_table(seed=20261203):
    plans=[('M→H',[('medium',25),('hard',25)]),('S→M→S',[('soft',17),('medium',16),('soft',17)],),('S→H→S',[('soft',15),('hard',20),('soft',15)]),('M→S→H',[('medium',20),('soft',15),('hard',15)]),('H→M→S',[('hard',25),('medium',15),('soft',10)]),('S→M→H',[('soft',15),('medium',20),('hard',15)])]
    result=[]
    for name,st in plans:
        total,_=race(st,seed)
        result.append((name,total,st))
    best=min(x[1] for x in result)
    for name,t,st in sorted(result,key=lambda x:x[1]):
        pitlaps=[]; running=0
        for _,n in st[:-1]:
            running+=n; pitlaps.append(f'{max(1,running-1)}–{min(P["race_laps"]-1,running+1)}')
        print(f'{name:8} stops={len(st)-1} window={",".join(pitlaps) or "—"} predicted={t:.1f}s delta={t-best:+.1f}s')
    return result

def qualifying(seed=20261203):
    rng=random.Random(seed); q=[]
    for slot,(pace,qoff) in enumerate(zip(P['car_pace_offset_s_by_slot'],P['qualifying_offset_s_by_slot'])):
        q.append((P['base_lap_s']+pace+qoff+rng.uniform(-P['qualifying_noise_range_s'],P['qualifying_noise_range_s']),slot))
    q.sort(); print('Qualifying order:', ' '.join(f'P{i+1}=slot{s} {t:.3f}s' for i,(t,s) in enumerate(q)))
    print(f'Pole–P12 spread: {q[-1][0]-q[0][0]:.3f}s')

def engineer_suggestion(state):
    """model-spec-v7 M10: cover means cliff_lap reaches all laps after target_lap."""
    target_lap=state['current_lap']+1
    remaining=P['race_laps']-state['current_lap']
    after_stop=P['race_laps']-target_lap
    if not state['is_active']:
        return {'action':'stay_out','compound':None,'target_lap':target_lap,'reason_code':'RETIRED',
                'after_stop_laps':after_stop,'covering':[]}
    current=state['tyre_compound']; current_params=P['compounds'][current]
    covering=sorted((name for name,c in P['compounds'].items()
                     if name!=current and c['cliff_lap']>=after_stop),
                    key=lambda name:(P['compounds'][name]['pace_offset_s'],name))
    if state['flag_state']=='SC':
        eligible=(state['tyre_age_laps']>=math.ceil(0.4*current_params['cliff_lap'])
                  and remaining>=5 and bool(covering))
        if eligible:
            return {'action':'box','compound':covering[0],'target_lap':target_lap,'reason_code':'SC_WINDOW',
                    'after_stop_laps':after_stop,'covering':covering}
    elif state['tyre_age_laps']>=current_params['cliff_lap']-1 and remaining>=3 and covering:
        return {'action':'box','compound':covering[0],'target_lap':target_lap,'reason_code':'CLIFF_WINDOW',
                'after_stop_laps':after_stop,'covering':covering}
    return {'action':'stay_out','compound':None,'target_lap':target_lap,'reason_code':'BELOW_THRESHOLD',
            'after_stop_laps':after_stop,'covering':covering}

def main():
    qualifying()
    print('\nPlanner rows, seed 20261203 (incidents off):')
    strategy_table()
    print('\nSC bunching illustration, interval to ahead (seconds):')
    print('lap 20 before SC: intervals 20.8, 6.3; P1 lead over P2 = 20.8s')
    print('lap 21, SC 1:    intervals 0.75, 0.75; cumulative gaps P1/P2/P3 = 0.00/0.75/1.50s')
    print('lap 22, SC 2:    intervals 0.75, 0.75; restart gaps remain 0.00/0.75/1.50s')
    print('\nRejoin projection, cumulative times P1..P12 = 0,8,...,88 s; player P7 at 48 s:')
    for flag,loss in [('GREEN',P['pit_loss_s']),('SC',P['sc_pit_loss_s']),('VSC',P['vsc_pit_loss_s'])]:
        projected=48+loss
        rivals=[8*i for i in range(12) if i != 6]
        print(f'{flag}: projected={projected:.1f}s; rejoin P{1+sum(t<projected for t in rivals)}')
    print('\nEngineer suggestions computed by engineer_suggestion():')
    cases=[
        ('A',{'current_lap':14,'flag_state':'GREEN','tyre_compound':'soft','tyre_age_laps':14,'is_active':True}),
        ('B',{'current_lap':21,'flag_state':'SC','tyre_compound':'medium','tyre_age_laps':20,'is_active':True}),
        ('C',{'current_lap':8,'flag_state':'GREEN','tyre_compound':'medium','tyre_age_laps':7,'is_active':True}),
    ]
    for name,state in cases:
        result=engineer_suggestion(state)
        action=(f"Box lap {result['target_lap']} for {result['compound']}" if result['action']=='box' else 'Stay out')
        print(f"Case {name}: lap={state['current_lap']} flag={state['flag_state']} "
              f"tyre={state['tyre_compound']} age={state['tyre_age_laps']}; "
              f"after-stop laps={result['after_stop_laps']}; covering={','.join(result['covering']) or 'none'}; "
              f"{action} ({result['reason_code']})")

    print('\nFull-race lap accounting for the three role-standard strategies:')
    for name,st in [('M→H',[('medium',25),('hard',25)]),('S→M→S',[('soft',17),('medium',16),('soft',17)]),('S→H→S',[('soft',15),('hard',20),('soft',15)])]:
        total,rows=race(st,seed=20261203)
        print(f'[{name}] total={total:.1f}s')
        for lap,c,age,fuel,wear,pit,t,cum in rows:
            print(f'{lap:02d} {c[0].upper()} age={age:02d} fuel={fuel:5.1f}kg deg={wear:5.2f}s pit={pit:4.0f}s lap={t:6.2f}s cum={cum:7.2f}s')

if __name__=='__main__': main()
