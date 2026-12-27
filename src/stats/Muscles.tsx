import { useState } from 'react'
import { ArrowRight, CalendarDays } from 'lucide-react'
import type { StatsData } from '../game/stats.ts'
import { change, dateLabel, number, period } from './format.ts'

// Each path is one half of a figure, mirrored at x=0. Only the six mapped
// primary groups receive colour. Joint lines are illustrative.
const outline = 'M0 3 Q10 3 10 13 L9 21 6 27 7 31 19 36 Q31 37 32 48 L33 58 36 72 Q42 81 42 88 L45 101 49 108 49 116 46 120 42 117 40 111 38 114 37 108 39 102 32 90 29 79 22 65 20 60 16 77 17 87 Q23 105 22 118 L18 143 17 152 Q21 164 16 181 L13 195 18 205 Q19 208 15 208 L6 208 5 204 6 194 4 173 5 152 3 141 0 116 Z'
const shared = {
  arms:'M24 56L31 50 32 61 35 72 31 76 26 69ZM30 78L36 74 40 83 44 101 40 102 33 89Z',
}
const front = {
  ...shared,
  shoulders:'M19 37 Q32 37 31 50 L24 56 21 45 15 39Z',
  chest:'M1 42L14 39 20 44 23 54 13 60 2 58Z',
  core:'M1 60L11 61 9 70 1 70ZM1 72H9V80H1ZM1 82H9L8 92 1 98ZM13 61L21 57 16 74 16 84 10 91 11 71Z',
  legs:'M17 89 Q24 111 20 126 L16 141 12 134 14 110 8 99ZM2 105L8 101 12 110 10 133 6 142 2 122ZM7 153L15 153 17 165 12 191 10 172ZM6 156L9 171 8 185 5 171Z'
}
const back = {
  ...shared,
  shoulders:'M19 37 Q32 37 31 50 L23 48 17 42Z',
  back:'M1 28L6 31 18 37 11 47 1 61ZM2 63L13 47 17 44 23 51 19 65 10 77 6 88 1 87ZM12 77L17 71 16 85 9 90Z',
  legs:'M1 94L10 89 17 88 21 105 Q16 116 1 109ZM2 111L11 114 9 136 6 143ZM13 114L21 108 20 126 16 144 11 136ZM6 155L10 150 11 170 8 177 5 169ZM12 150L17 154 18 166 14 179 12 174Z'
}
const palette = ['#d9dac8','#f4c373','#ee9146','#dc5b31','#a42e20']

function heat(sets:number, max:number) {
  return sets ? palette[Math.ceil(sets/max*4)] : palette[0]
}

export function MuscleMap({muscles,selected}:{muscles:StatsData['muscles'],selected?:string}) {
  const counts = new Map(muscles)
  const max = muscles[0]?.[1] ?? 0
  return <div className="anatomy">
    <svg viewBox="0 0 210 226" aria-hidden="true">
      {[front,back].map((paths,index)=><g key={index} transform={'translate('+(52+106*index)+' 0)'}>
        {[1,-1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
          <path d={outline} fill="#e3e3d2"/>
          <path d={outline.slice(0,-1)} fill="none" stroke="#939f8b" strokeWidth=".8"/>
          {Object.entries(paths).map(([key,d])=><path key={key} d={d}
            fill={selected && key!==selected ? palette[0] : heat(counts.get(key)??0,max)}
            stroke={selected===key?'var(--ink)':'var(--paper)'} strokeWidth=".9" strokeLinejoin="round"/>)}
        </g>)}
        <text y="223" textAnchor="middle" fontSize="10" fontWeight="700" fill="currentColor">{index?'Back':'Front'}</text>
      </g>)}
    </svg>
    <div className="heat-key">0 {palette.map(color=><i key={color} style={{background:color}}/>)} {number(max)} sets</div>
  </div>
}

export function MuscleList({muscles,select,selected}:{
  muscles:StatsData['muscles'],select:(group:string)=>void,selected?:string
}) {
  return <div className="ranked">{muscles.map(([name,n])=>
    <button className="muscle" key={name} onClick={()=>select(name)} aria-pressed={selected?name===selected:undefined}>
      <span>{name}</span><span className="rank-bar"><i style={{width:n/muscles[0][1]*100+'%',background:heat(n,muscles[0][1])}}/></span>
      <b>{number(n)}</b>
    </button>)}</div>
}

export function Muscles({stats,live,pick,select}:{stats:StatsData,live:boolean,pick:string,select:(name:string)=>void}) {
  const {groups,muscles,bins,current,previous} = stats
  const name = muscles.find(([key])=>key===pick)?.[0] ?? muscles[0]?.[0]
  const group = groups.get(name)
  const [selected,setSelected] = useState<number>()
  if (!group) return <p>No muscle sets recorded for this period. {live?'Only exercises with a known primary muscle are counted.':'Try a custom workout to record sets.'}</p>
  const total = muscles.find(([key])=>key===name)![1]
  const peak = Math.max(...group.bins)
  const active = bins.findIndex(b=>b.end===selected)
  const index = active<0 ? bins.length-1 : active
  return <>
    <div className="stats-grid muscle-detail">
      <div>
        <h2>Working sets by muscle</h2>
        <div className="map-pair">
          <MuscleMap muscles={muscles} selected={name}/>
          <MuscleList muscles={muscles} select={select} selected={name}/>
        </div>
        <small>Choose a group to see its history. Colour shows set count relative to the busiest group. “Other” has no body location.</small>
      </div>
      <div>
        <div className="eyebrow"><CalendarDays/>Last trained · {dateLabel(group.last,live)}</div>
        <h2>{name} · {number(total)} sets</h2>
        <div className="muscle-facts">
          <span><b>{number(total/current.sets*100)}%</b> of sets</span>
          <span><b>{group.days}</b> training {group.days===1?'day':'days'}</span>
          <span><b>{number(total/group.days)}</b> sets per active day</span>
        </div>
        {previous && <small>{change(total,group.prior)} vs {number(group.prior)} sets in the previous period</small>}
        <div className="bars group-trend">{bins.map((b,i)=><button key={b.end} aria-label={period(b,live)+' · '+group.bins[i]+' sets'}
          aria-pressed={i===index} onClick={()=>setSelected(b.end)} onFocus={()=>setSelected(b.end)} onMouseEnter={()=>setSelected(b.end)}>
          <span style={{height:group.bins[i]/peak*100+'%'}}/>
        </button>)}</div>
        <div className="dates"><span>{dateLabel(bins[0].start,live)}</span>{bins.length>1 && dateLabel(stats.end,live)}</div>
        <div className="reading" aria-live="polite">{period(bins[index],live)} · {number(group.bins[index])} sets</div>
      </div>
    </div>
    <p className="method">{live?'Each working set counts once toward the primary muscle group.':'Demo workouts may have lifting volume without set counts.'} Unweighted working sets count. Shading covers whole groups, so it cannot distinguish individual muscles within a group.</p>
  </>
}

export function MusclePreview({stats,select}:{stats:StatsData,select:(group:string)=>void}) {
  return <div>
    <div className="stats-head"><h2>Sets by muscle</h2>
      {stats.muscles.length>0 && <button className="text-link" onClick={()=>select('')}>Explore <ArrowRight/></button>}</div>
    {stats.muscles.length ? <div className="map-pair">
      <MuscleMap muscles={stats.muscles}/>
      <MuscleList muscles={stats.muscles} select={select}/>
    </div> : <p>No muscle sets recorded for these workouts.</p>}
    {stats.current.legs>0 && !stats.groups.get('legs')?.days && <small>Leg volume is recorded without leg set counts.</small>}
  </div>
}
