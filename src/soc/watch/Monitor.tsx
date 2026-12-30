import {useLayoutEffect,useRef,useState} from 'react'
import {Pixel} from '../Pixel.tsx'
import {balance,cost,type Incident} from './engine.ts'
import {timing} from './handover.ts'
import {rules} from './rules.ts'
import {report,techniqueNames,type Session,type Response} from './briefs.ts'

export function Monitor({session,incident,apply,close}:{
  session:Session,incident:Incident,apply:(choice:Response)=>void,close:()=>void
}) {
  const [selected,select]=useState<Response>()
  const actions=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const bar=actions.current
    if(!selected||!bar) return
    const choice=bar.closest('article')?.querySelector('input:checked')?.parentElement
    if(!choice) return
    // Keep the chosen wording and its separate confirmation together.
    // With very large text, prefer keeping the choice in view.
    const bottom=bar.getBoundingClientRect().bottom
    if(bottom>innerHeight&&bottom-choice.getBoundingClientRect().top<innerHeight-24)
      bar.scrollIntoView({block:'nearest'})
  },[selected])
  const {brief,details}=report(session,incident)
  const price=cost(incident)
  const missing=price-balance(session.watch)
  return <article className="watch-monitor" aria-labelledby="monitor-title" data-level={incident.level}>
    <div className="watch-meta"><span>{incident.level}{incident.level==='Major'?' '+incident.stage+'/3':''} · {incident.room}</span><button onClick={close}><Pixel name="left"/>Desk</button></div>
    <h2 id="monitor-title">{brief.title}</h2>
    <p>{brief.summary}</p>
    <p className="watch-timing">{timing(session.watch,incident)}</p>
    <h3>Evidence</h3>
    <ol>{details.evidence.map(line=><li key={line}>{line}</li>)}</ol>
    <fieldset>
      <legend>Choose a response</legend>
      {details.responses.map((response,index)=><label key={response.text}>
        <input type="radio" name="response" value={index} checked={response===selected} onChange={()=>select(response)}/>
        <b aria-hidden="true">{'ABCD'[index]}</b>
        <span>{response.text}</span>
        <strong><Pixel name="bolt"/>{price}</strong>
      </label>)}
    </fieldset>
    <p>Wrong choices cost 25% ({price*rules.wrongFraction} credits) and leave the incident open.</p>
    <div className="watch-actions" ref={actions}>
      <span>{missing>0?missing+' more credits needed':balance(session.watch)+' credits available'}</span>
      <button className="bp-primary" disabled={!selected||missing>0} onClick={()=>selected&&apply(selected)}>Apply response <Pixel name="right"/></button>
    </div>
  </article>
}

export type Receipt={mapping:string|null,gains:string[],promotion?:string,points:number,toward?:string,choice:Response,lesson:string,spent:number,delta:number,follow:string,continues:boolean}
export function Debrief({receipt,back}:{receipt:Receipt,back:()=>void}) {
  const {choice,lesson,spent,delta,follow,continues,points,toward}=receipt
  return <article className="watch-monitor watch-result" aria-labelledby="result-title">
    <div className="watch-meta">After action · −{spent} credits {delta>0?' · +'+delta+' health':''}</div>
    <h2 id="result-title">{choice.grade==='wrong'?'Still open':continues?'Stage complete':choice.grade==='best'?'Incident resolved':'Contained for now'}</h2>
    <p><b>{choice.text}</b></p>
    <p>{choice.why}</p>
    {choice.grade==='acceptable'&&<p>Expect a low incident in {follow} in 3 to 6 days.</p>}
    {choice.grade!=='wrong'&&<blockquote><Pixel name="star"/>{lesson}</blockquote>}
    {choice.grade!=='wrong'&&receipt.mapping&&<p className="watch-reference">
      MITRE ATT&amp;CK · {receipt.mapping} · {techniqueNames[receipt.mapping]}
    </p>}
    {points>0&&<p className="watch-points">+{points} rank {points===1?'point':'points'}{toward&&!receipt.promotion?' · '+toward:''}</p>}
    {receipt.promotion&&<h3>Promoted to {receipt.promotion}</h3>}
    {!!receipt.gains.length&&<p className="watch-earned">Pins earned · {receipt.gains.join(' · ')}</p>}
    <button className="bp-primary" onClick={back}>{choice.grade==='wrong'?'Try again':continues?'Next stage':'Return to desk'} <Pixel name="right"/></button>
  </article>
}
