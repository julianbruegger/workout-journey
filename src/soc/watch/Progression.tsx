import {useEffect,useRef,useState} from 'react'
import {Pixel} from '../Pixel.tsx'
import {awards,benefit,effectText,position} from './career.ts'
import {balance,cost,type Watch} from './engine.ts'
import {career,gear,prices} from './rules.ts'
import {stamp,sprites} from './sprites.ts'

function Item({name}:{name:string}) {
  const canvas=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const ctx=canvas.current!.getContext('2d')!
    ctx.clearRect(0,0,13,13)
    stamp(ctx,name,0,13-sprites[name].length)
  },[name])
  return <canvas aria-hidden="true" ref={canvas} width={13} height={13}/>
}

function Shelf({watch,install}:{watch:Watch,install:(id:number)=>void}) {
  const [item,select]=useState(()=>Math.max(0,gear.findIndex((_,n)=>!watch.equipment.includes(n))))
  const selected=useRef<HTMLButtonElement>(null)
  const {name}=gear[item]
  const owned=watch.equipment.includes(item)
  const cash=balance(watch)
  const after=cash-prices[item]
  const reserve=watch.open.reduce((total,i)=>total+cost(i),0)
  const reports=watch.open.length
  function purchase() {
    install(item)
    // Installation removes its button. Keep keyboard focus on the tool.
    selected.current?.focus()
  }
  return <>
    <p>{cash} credits · {watch.equipment.length} of {gear.length} installed</p>
    <div className="watch-shelf">
      {gear.map(({name,sprite},id)=>{
        const here=watch.equipment.includes(id)
        return <button key={name} ref={item===id?selected:null} onClick={()=>select(id)} aria-pressed={item===id}
          aria-label={name+', '+(here?'installed':prices[id]+' credits')}>
          <Item name={sprite}/>
          {here?<Pixel name="check"/>:<span>{prices[id]}</span>}
        </button>
      })}
    </div>
    <div className="watch-item" aria-live="polite">
      <h3>{name}</h3>
      <p>{effectText(gear[item])}</p>
      {owned?<p><Pixel name="check"/> Installed on the shelf.</p>:<>
        {after>=0&&reserve>after&&<p className="watch-short">{reports===1
          ?'This leaves too little for 1 open report.'
          :'One response per open report costs '+reserve+' credits. You’d be '+(reserve-after)+' short.'}</p>}
        <div className="watch-actions">
          <button className="bp-primary" disabled={after<0} onClick={purchase}>Install · {prices[item]} credits</button>
          <span>{after>=0?after+' left after purchase':-after+' more credits needed'}</span>
        </div>
      </>}
    </div>
  </>
}

function Wall({watch}:{watch:Watch}) {
  const {points,rank,title,next}=position(watch)
  const list=awards(watch)
  const extra=benefit(watch,'points')
  return <>
    <h3>{title}</h3>
    <p>Rank {rank+1} of {career.ranks.length} · {points} points</p>
    <div className="watch-pins" aria-hidden="true">{career.ranks.map(([,name],n)=>
      <span key={name} data-earned={n<=rank}><Pixel name="star"/></span>)}</div>
    <p>{next?next[0]-points+' points to '+next[1]+'.':'You lead the whole building.'} Earn {career.fix} points per resolved incident and {career.best+extra} for each best decision{extra?' with the Case printer':''}.</p>
    <h3>Achievements · {list.filter(a=>a.earned).length} of {list.length}</h3>
    <ul>{list.map(({name,detail,earned})=><li key={name} data-earned={earned}>
      <Pixel name={earned?'star':'files'}/>
      <div><b>{name}</b> · {earned?'Earned':'Locked'}<br/>{detail}</div>
    </li>)}</ul>
  </>
}

export function Progression({watch,install}:{watch:Watch,install:(id:number)=>void}) {
  const dialog=useRef<HTMLDialogElement>(null)
  const [panel,open]=useState<'shelf'|'wall'>()
  const shelf=panel==='shelf'
  const available=balance(watch)
  const affordable=gear.filter((_,n)=>prices[n]<=available&&!watch.equipment.includes(n)).length
  useEffect(()=>{
    if(!panel) return
    const element=dialog.current!
    element.showModal()
    element.scrollTop=0
  },[panel])
  return <>
    <div className="watch-rail">
      <button aria-haspopup="dialog" onClick={()=>open('shelf')}>
        <Pixel name="cpu"/><span>Equipment shelf<small>{watch.equipment.length} installed{affordable?' · '+affordable+' in reach':''}</small></span>
      </button>
      <button aria-haspopup="dialog" onClick={()=>open('wall')}>
        <Pixel name="star"/><span>Career wall<small>{position(watch).title}</small></span>
      </button>
    </div>
    {panel&&<dialog className="watch-panel" ref={dialog} onClose={()=>open(undefined)} aria-labelledby="watch-panel-title">
      <div className="watch-meta">
        <h2 id="watch-panel-title">{shelf?'Equipment shelf':'Career wall'}</h2>
        <button className="bp-key" onClick={()=>dialog.current?.close()}>Close</button>
      </div>
      {shelf?<Shelf watch={watch} install={install}/>:<Wall watch={watch}/>}
    </dialog>}
  </>
}
