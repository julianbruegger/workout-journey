import {useEffect,useRef,useState} from 'react'
import {Volume2,VolumeX} from 'lucide-react'

// Only public place names are spoken, and only by a voice installed on the
// device. The two-note station chime works even when there is no local voice.
function railway(ctx:AudioContext){
  function strike(hz:number,delay:number,volume:number,seconds:number,metal=false){
    const source=ctx.createOscillator()
    source.type=metal?'sine':'triangle'
    const gain=ctx.createGain()
    const t=ctx.currentTime+delay
    source.frequency.setValueAtTime(hz,t)
    if(!metal)source.frequency.exponentialRampToValueAtTime(hz*.45,t+seconds)
    gain.gain.setValueAtTime(.0001,t)
    gain.gain.exponentialRampToValueAtTime(volume,t+.004)
    gain.gain.exponentialRampToValueAtTime(.0001,t+seconds)
    source.connect(gain).connect(ctx.destination)
    source.start(t)
    source.stop(t+seconds)
  }
  let speaking=false
  return {
    wheel(echo:boolean){
      for(let i=0;i<(echo?3:1);i++){
        const gain=.14/(1+i*2)
        strike(188,.15*i,gain,.085)
        strike(134,.15*i+.074,gain*.85,.09)
        strike(1040,.15*i,gain*.11,.06,true)
      }
    },
    bell(){
      for(const delay of [0,.28]){
        strike(539,delay,.075,.57,true)
        strike(815,delay,.044,.32,true)
        strike(1235,delay,.022,.19,true)
      }
    },
    station(name:string){
      strike(784,0,.055,.28,true)
      strike(1046,.14,.054,.44,true)
      const speech=window.speechSynthesis
      const voice=speech?.getVoices().find(v=>v.localService&&v.lang.startsWith('en'))
      if(!voice||speech.speaking||speech.pending)return
      const cue=new SpeechSynthesisUtterance(name)
      cue.voice=voice
      cue.volume=.55
      cue.onend=cue.onerror=()=>{speaking=false}
      speaking=true
      speech.speak(cue)
    },
    silence(){
      if(speaking)window.speechSynthesis.cancel()
      speaking=false
      void ctx.close().catch(()=>{})
    },
  }
}

type Cue={travel:number,cow?:boolean,station?:string,tunnel?:boolean,playing?:boolean}
export default function RailSound({travel,cow,station,tunnel,playing=true}:Cue){
  const sound=useRef<ReturnType<typeof railway>|null>(null)
  const [state,setState]=useState<'off'|'on'|'unavailable'>('off')
  const previous=useRef({travel,cow,station})
  function stop(){
    sound.current?.silence()
    sound.current=null
  }
  useEffect(()=>{
    function hidden(){
      if(document.hidden&&sound.current){stop();setState('off')}
    }
    document.addEventListener('visibilitychange',hidden)
    return ()=>{document.removeEventListener('visibilitychange',hidden);stop()}
  },[])
  useEffect(()=>{
    const last=previous.current
    previous.current={travel,cow,station}
    const audio=sound.current
    if(!audio||!playing||document.hidden)return
    if(cow&&!last.cow)audio.bell()
    if(travel>last.travel)audio.wheel(!!tunnel)
    if(station&&station!==last.station&&travel>=last.travel)audio.station(station)
  },[travel,cow,station,tunnel,playing])
  function toggle(){
    if(sound.current){stop();setState('off');return}
    try{
      const ctx=new AudioContext()
      const audio=railway(ctx)
      sound.current=audio
      setState('on')
      void ctx.resume().then(()=>{
        if(sound.current!==audio||document.hidden)return
        if(cow)audio.bell()
        else if(station)audio.station(station)
        else audio.wheel(!!tunnel)
      }).catch(()=>{if(sound.current===audio){stop();setState('unavailable')}})
    }catch{setState('unavailable')}
  }
  return <button className="rail-sound" aria-pressed={state==='on'} aria-label={'Sound '+state+' · Railway sounds'}
    disabled={state==='unavailable'} onClick={toggle}>
    {state==='on'?<Volume2/>:<VolumeX/>}Sound {state}
  </button>
}
