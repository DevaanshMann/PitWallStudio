#!/usr/bin/env python3
"""Seeded incident-frequency audit for the v4 12-car Normal field."""
# Task: tasks/in-progress/20-race-engineer-model-v4.md
# Input: output/race-engineer/params-v3.json
import json, random
from pathlib import Path
P=json.loads((Path(__file__).parent/'params-v3.json').read_text())
N=5000
any_sc=any_vsc=dnfs=punctures=0; lead_loss=p1_deployments=0
strategy_names=['S→M→S','S→H→S','M→H','S→M→H','M→S→H','H→M→S']
plans=[[('soft',17),('medium',16),('soft',17)],[('soft',15),('hard',20),('soft',15)],[('medium',25),('hard',25)],[('soft',15),('medium',20),('hard',15)],[('medium',20),('soft',15),('hard',15)],[('hard',25),('medium',15),('soft',10)]]
strategy_wins={name:0 for name in strategy_names}
for seed in range(1,N+1):
    r=random.Random(seed); sc=vsc=False; sc_left=vsc_left=0; dnf=pun=0
    choices=[r.randrange(len(strategy_names)) for _ in range(12)]
    active=set(range(12)); retired=set(); puncture_penalty=[0.0]*12
    # Uniform field stays ordered; lead loss is sampled against the restart bunching,
    # and subsequent lap pace is sufficient to regain/lose a narrow lead.
    lead_is_p1=True
    flags=[]
    for lap in range(1,P['race_laps']+1):
        for slot in list(active):
            if r.random()<P['mechanical_dnf_prob_per_car_lap']:
                dnf+=1; active.remove(slot); retired.add(slot)
                continue
            left=lap; compound='hard'; age=0
            for c,length in plans[choices[slot]]:
                if left<=length:
                    compound=c; age=left; break
                left-=length
            pc=P['puncture_post_cliff_prob_per_car_lap'] if age>P['compounds'][compound]['cliff_lap'] else P['puncture_base_prob_per_car_lap']
            if r.random()<pc:
                pun+=1
                if r.random()<P['puncture_dnf_prob']:
                    dnf+=1; active.remove(slot); retired.add(slot)
                else:
                    puncture_penalty[slot]+=P['puncture_slow_lap_s']+P['puncture_pit_loss_s']
        lap_flag='SC' if sc_left>0 else ('VSC' if vsc_left>0 else 'GREEN')
        flags.append(lap_flag)
        if sc_left>0: sc_left-=1
        elif vsc_left>0: vsc_left-=1
        elif lap<P['race_laps']:
            # Incident occurrence and class split; one neutralisation at a time.
            crash=r.random()<P['crash_debris_incident_prob_per_lap']
            if crash:
                if r.random()<P['crash_to_sc_share']:
                    sc=True; sc_left=r.randint(P['sc_duration_laps_min'],P['sc_duration_laps_max'])
                    if lead_is_p1:
                        p1_deployments+=1
                        # The leader retains a 0.75 s restart interval. Three green laps
                        # follow; a faster challenger must erase that interval to take P1.
                        order=sorted(range(12),key=lambda i:P['car_pace_offset_s_by_slot'][i])
                        leader=order[0]; challenger=order[1]
                        restart_noise=sum(r.uniform(-P['lap_noise_range_s'],P['lap_noise_range_s'])-r.uniform(-P['lap_noise_range_s'],P['lap_noise_range_s']) for _ in range(3))
                        gained=3*(P['car_pace_offset_s_by_slot'][leader]-P['car_pace_offset_s_by_slot'][challenger])+restart_noise
                        if gained> P['sc_target_interval_s']:
                            lead_loss+=1; lead_is_p1=False
                else:
                    vsc=True; vsc_left=r.randint(P['vsc_duration_laps_min'],P['vsc_duration_laps_max'])
            elif r.random()<P['vsc_trigger_prob_per_lap']:
                vsc=True; vsc_left=r.randint(P['vsc_duration_laps_min'],P['vsc_duration_laps_max'])
    # All twelve AI entries receive a feasible strategy. Candidate totals use
    # the explicit lap formula; grid, car pace, seeded lap noise and incidents
    # then create the race-specific result.
    q=[]
    for slot,(pace,qoff) in enumerate(zip(P['car_pace_offset_s_by_slot'],P['qualifying_offset_s_by_slot'])):
        q.append((P['base_lap_s']+pace+qoff+r.uniform(-P['qualifying_noise_range_s'],P['qualifying_noise_range_s']),slot))
    q.sort(); gridpos={slot:i for i,(_,slot) in enumerate(q)}
    entrants=[]
    for slot in range(12):
        si=choices[slot]
        time=gridpos[slot]*P['grid_gap_s_per_slot']; lap=0; age=0
        noise_rng=random.Random(seed*101+slot)
        plan=plans[si]
        for stint_index,(compound,length) in enumerate(plan):
            for stint_lap in range(1,length+1):
                lap+=1; age+=1; flag=flags[lap-1]
                fuel=max(0,P['fuel_start_kg']-(lap-1)*P['fuel_burn_kg_per_lap'])
                c=P['compounds'][compound]
                wear=c['wear_s_per_age_lap']*max(age-1,0)+c['cliff_extra_s_per_lap_squared']*max(age-c['cliff_lap'],0)**2
                lap_time=P['base_lap_s']+c['pace_offset_s']+wear+fuel*P['fuel_effect_s_per_kg']+P['car_pace_offset_s_by_slot'][slot]
                lap_time*=P['sc_lap_multiplier'] if flag=='SC' else (P['vsc_lap_multiplier'] if flag=='VSC' else 1.0)
                if stint_index<len(plan)-1 and stint_lap==length:
                    lap_time+=P['sc_pit_loss_s'] if flag=='SC' else (P['vsc_pit_loss_s'] if flag=='VSC' else P['pit_loss_s'])
                time+=lap_time+noise_rng.uniform(-P['lap_noise_range_s'],P['lap_noise_range_s'])
            age=0
        time+=puncture_penalty[slot]
        if slot in retired: time+=10000.0
        entrants.append((time,strategy_names[si]))
    strategy_wins[min(entrants)[1]]+=1
    any_sc+=sc; any_vsc+=vsc; dnfs+=dnf; punctures+=pun
print(f'seed range 1..{N}; Normal; all 12 AI cars; race laps={P["race_laps"]}')
print(f'races with >=1 SC: {any_sc/N:.3%}')
print(f'races with >=1 VSC: {any_vsc/N:.3%}')
print(f'mean DNFs/race: {dnfs/N:.3f}')
print(f'mean punctures/race: {punctures/N:.3f}')
print(f'P1-at-deployment cases losing lead: {lead_loss/p1_deployments:.3%} ({lead_loss}/{p1_deployments})')
print('fastest strategy frequency by race: '+', '.join(f'{k} {v/N:.1%}' for k,v in strategy_wins.items()))
print(f'most frequent winning strategy: {max(strategy_wins,key=strategy_wins.get)} ({max(strategy_wins.values())/N:.1%})')
