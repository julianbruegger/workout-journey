import {useEffect,useLayoutEffect,useRef,useState,type Ref} from 'react'
import {Download,Share2,Stamp,Ticket,X} from 'lucide-react'
import {savePng,shareableFile} from './sharePng.ts'
import './rest-day.css'

const filename='rest-day-pass.png'
const alt='Berta, an Alpine cow in a station cap, signs a rest day pass. “Please excuse this lifter. I was on the tracks.” Berta, Head of Delays.'

export default function RestDayPass({onOpen,ref}:{onOpen:()=>void,ref:Ref<HTMLButtonElement>}){
  const [open,setOpen]=useState(false)
  return <>
    <button ref={ref} className="rest-ticket" aria-haspopup="dialog" onClick={event=>{
      event.currentTarget.focus({preventScroll:true})
      onOpen()
      setOpen(true)
    }}><Ticket/>Rest day pass</button>
    {open&&<Pass close={()=>setOpen(false)}/>}
  </>
}

function Pass({close}:{close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const action=useRef<HTMLButtonElement>(null)
  const [print,setPrint]=useState<{png:Blob,file:File|null,url:string}>()
  const [attempt,setAttempt]=useState(0)
  const [failed,setFailed]=useState(false)
  const [approved,setApproved]=useState(false)
  const [sharing,setSharing]=useState(false)
  const [error,setError]=useState('')
  useLayoutEffect(()=>{
    const panel=dialog.current!
    panel.showModal()
    return ()=>panel.close()
  },[])
  useEffect(()=>{
    const controller=new AbortController()
    let url:string|undefined
    async function prepare(){
      const response=await fetch('/'+filename,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'})
      if(!response.ok)throw Error('Pass unavailable')
      const png=await response.blob()
      if(controller.signal.aborted)return
      if(png.type!=='image/png')throw Error('Expected a PNG')
      const image=new Image()
      image.src=url=URL.createObjectURL(png)
      await image.decode()
      if(controller.signal.aborted)return
      if(image.naturalWidth!==1080||image.naturalHeight!==1350)throw Error('Unexpected pass size')
      setPrint({png,file:shareableFile(png,filename),url})
    }
    prepare().catch(()=>{if(!controller.signal.aborted)setFailed(true)})
    return ()=>{
      controller.abort()
      if(url)URL.revokeObjectURL(url)
    }
  },[attempt])
  useLayoutEffect(()=>{
    if(approved||attempt>0&&print)action.current?.focus({preventScroll:true})
  },[approved,attempt,print])
  async function share(){
    if(!print?.file||sharing)return
    setError('')
    setSharing(true)
    try{
      await navigator.share({files:[print.file]})
    }catch(error){
      if(!(error instanceof DOMException&&error.name==='AbortError'))setError('Couldn’t share the pass. Save the PNG to share it from your device.')
    }finally{setSharing(false)}
  }
  return <dialog ref={dialog} className="rest-pass" aria-label="Rest day pass" onCancel={e=>{e.preventDefault();close()}}>
    <div className="rest-heading">
      <h2>Berta’s excuse note</h2>
      <button aria-label="Close rest day pass" onClick={close}><X/></button>
    </div>
    {print?<div className="rest-print" data-stamped={approved}>
      <img className="rest-base" src={print.url} alt={alt} draggable={false}/>
      {approved?<img className="rest-seal" src={print.url} alt="" draggable={false}/>:
        <button aria-label="Stamp here" onClick={()=>setApproved(true)}><Stamp/></button>}
    </div>:failed?<div className="rest-unavailable">
      <p role="alert">Berta’s pass couldn’t load.</p>
      <button onClick={()=>{setFailed(false);setAttempt(a=>a+1)}}>Retry pass</button>
    </div>:<p role="status">Printing your pass…</p>}
    {print&&<div className="rest-footer">
      <div className="rest-actions">
        {!approved?<button className="rest-stamp" ref={action} onClick={()=>setApproved(true)}>
          <Stamp/>Stamp my pass
        </button>:<>
          <button ref={action} onClick={()=>{
            setError('')
            try{savePng(print.png,filename)}catch{setError('Couldn’t save the pass. Try another browser.')}
          }}><Download/>Save PNG</button>
          {print.file&&<button onClick={share} disabled={sharing}><Share2/>Share pass</button>}
        </>}
      </div>
      <small role="status">{approved?'Approved. No workout data included.':'A souvenir only. Your trip stays the same.'}</small>
      {error&&<p role="alert">{error}</p>}
    </div>}
  </dialog>
}
