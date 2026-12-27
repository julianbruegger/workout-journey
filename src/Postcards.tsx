import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Download, Mail, Share2 } from 'lucide-react'
import { stations } from './game/stations.ts'
import type { Crossing, Vehicle } from './game/engine.ts'
import Scene from './Scene.tsx'
import {drawPostmark,postcardPng} from './postcardArt.ts'
import {savePng,shareableFile} from './sharePng.ts'
import './postcards.css'

type Station = (typeof stations)[number]

async function illustrate(ctx:CanvasRenderingContext2D,element:SVGSVGElement){
  const svg=element.cloneNode(true) as SVGSVGElement
  svg.setAttribute('width','1200')
  svg.setAttribute('height','360')
  const file=new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'})
  const url=URL.createObjectURL(file)
  try {
    const image=new Image()
    image.src=url
    await image.decode()
    ctx.drawImage(image,0,0)
  } finally { URL.revokeObjectURL(url) }
}

function Souvenir({station,vehicle,illustrated,arrival}:{
  station:Station,vehicle:Vehicle,illustrated:boolean,arrival:string
}){
  const frame=useRef<HTMLDivElement>(null)
  const stamp=useRef<HTMLCanvasElement>(null)
  const photo=useRef<HTMLCanvasElement>(null)
  const [art,setArt]=useState<'3d'|'illustrated'>()
  const [prepared,setPrepared]=useState<{png:Blob,file:File|null}>()
  const [error,setError]=useState('')
  const [sharing,setSharing]=useState(false)
  const [attempt,setAttempt]=useState(0)
  const filename='narvik-'+station.km+'.png'

  useEffect(()=>{
    let active=true
    const plate=photo.current!,mark=stamp.current!
    const drawing=frame.current!.querySelector('svg')!
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting))return
      observer.disconnect()
      void prepare().catch(()=>{
        if(active)setError('Couldn’t prepare this postcard. Try again or use another browser.')
      })
    },{rootMargin:'160px'})
    // A long workout log can open well below the postcard.
    observer.observe(plate)
    async function prepare(){
      await document.fonts.ready
      if(!active)return
      const ctx=plate.getContext('2d')!
      let rendered=false
      if(!illustrated){
        try{
          const {drawStation}=await import('./miniature/stationPhoto.ts')
          if(!active)return
          drawStation(ctx,station.km,vehicle)
          rendered=true
        }catch{ /* The stamp and download also work without WebGL. */ }
      }
      if(!rendered)await illustrate(ctx,drawing)
      if(!active)return
      drawPostmark(mark,station)
      setArt(rendered?'3d':'illustrated')
      const png=await postcardPng(plate,mark,station)
      if(active)setPrepared({png,file:shareableFile(png,filename)})
    }
    return ()=>{active=false;observer.disconnect()}
  },[attempt,station,vehicle,illustrated,filename])

  function download() {
    if(!prepared) return
    setError('')
    try {
      savePng(prepared.png,filename)
    } catch { setError('Couldn’t save this postcard. Try downloading it in another browser.') }
  }

  async function share() {
    if(!prepared?.file || sharing) return
    setSharing(true)
    setError('')
    try {
      // The native chooser must open in the user's click, before any await.
      await navigator.share({files:[prepared.file]})
    } catch(error) {
      if(!(error instanceof DOMException && error.name==='AbortError')) {
        setError('Couldn’t share this postcard. Save the PNG and share it from your device.')
      }
    } finally { setSharing(false) }
  }
  return <>
    <div className="souvenir" data-art={art}>
      <div ref={frame} className="print">
        <Scene km={station.km} vehicle={vehicle}/>
        <canvas ref={photo} width="1200" height="360" aria-hidden="true"/>
      </div>
      <div className="postcard-copy">
        <canvas ref={stamp} width="288" height="220" aria-hidden="true"/>
        <h2 id="greeting"><span>Greetings from </span>{station.name}</h2>
        <p id="postcard-joke">{station.joke}</p>
      </div>
    </div>
    <small>{arrival}</small>
    <div className="card-actions">
      {error && !prepared ? <button onClick={()=>{setError('');setAttempt(a=>a+1)}}>Retry postcard</button> :
        <button disabled={!prepared} onClick={download}><Download/>Save postcard as PNG</button>}
      {prepared?.file && <button disabled={sharing} onClick={share}><Share2/>Share postcard</button>}
    </div>
    {error && <p role="alert">{error}</p>}
  </>
}

export default function Postcards({km,vehicle,crossings,date,illustrated,request}:{
  km:number,vehicle:Vehicle,crossings:Crossing[],date:(at:number)=>string,illustrated:boolean,request?:{card:number}
}) {
  const reached=stations.filter(s=>s.km>0 && s.km<=km).reverse()
  const [choice,setChoice]=useState(0)
  const picker=useRef<HTMLSelectElement>(null)
  const station=reached.find(s=>s.km===choice) ?? reached[0]
  useLayoutEffect(()=>{
    if(!request||!picker.current)return
    setChoice(request.card)
    picker.current.focus({preventScroll:true})
    picker.current.closest('section')?.scrollIntoView({block:'center'})
  },[request])
  if(!station)return <p>Your first postcard unlocks in Lucerne, 15 km from the start.</p>
  const arrival=crossings.find(c=>c.km>=station.km)
  const details=arrival?'Reached '+date(arrival.at)+' · '+(arrival.liftedKg/1000).toLocaleString('en-US',{maximumFractionDigits:2})+' t lifted':''
  return <section className="postcards">
    <label className="row"><Mail/>Postcards ({reached.length})
      <select ref={picker} aria-describedby="postcard-number postcard-joke" value={station.km} onChange={event=>setChoice(Number(event.target.value))}>
        {reached.map(s=><option key={s.km} value={s.km}>{s.name}</option>)}
      </select>
    </label>
    <span id="postcard-number" hidden>Postcard {stations.indexOf(station)} of {stations.length-1} at km {station.km}.</span>
    <Souvenir key={station.km+'-'+vehicle+'-'+illustrated} station={station} vehicle={vehicle} illustrated={illustrated} arrival={details}/>
  </section>
}
