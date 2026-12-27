import {stations} from './game/stations.ts'

type Station=(typeof stations)[number]
const ink='#153f34',paper='#fbf7ec'
const display=(size:number)=>'800 '+size+'px "Barlow Condensed", sans-serif'

// The collection number and kilometre are fixed for each station. No trip dates.
export function drawPostmark(canvas:HTMLCanvasElement,station:Station){
  const ctx=canvas.getContext('2d')!
  const number=stations.indexOf(station)
  const color=station.km<140?'#bf391f':station.km<1150?ink:station.km<1530?'#a02e33':station.km<2950?'#166487':'#253956'
  ctx.clearRect(0,0,canvas.width,canvas.height)
  ctx.save()
  ctx.translate(198,110)
  ctx.rotate(.105)
  ctx.fillStyle=color
  ctx.fillRect(-75,-90,150,180)
  ctx.globalCompositeOperation='destination-out'
  function circle(x:number,y:number,r:number){
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }
  for(let i=0;i<10;i++)for(const y of [-90,90])circle(-67.5+15*i,y,4)
  for(let i=0;i<12;i++)for(const x of [-75,75])circle(x,-82.5+15*i,4)
  ctx.globalCompositeOperation='source-over'
  ctx.fillStyle=paper
  ctx.fillRect(-65,-80,130,160)
  ctx.fillStyle=color
  ctx.fillRect(-61,-76,122,109)
  ctx.fillStyle='#ffca54'
  circle(23,-43,22)
  ctx.fillStyle=paper
  ctx.fill(new Path2D('M-61 22 -22 -55 10 -5 24 -25 61 22Z'))
  ctx.fillStyle=color
  ctx.fill(new Path2D('M-51 23 -22 -39 -4 -10 -14 -16 -21 -9 -28 -18Z M-19 23 -3 -4 15 23Z M11 2 24 -16 51 23 25 10 23 -4Z'))
  ctx.textAlign='center'
  ctx.font=display(36)
  ctx.fillText(String(number).padStart(2,'0')+' / '+(stations.length-1),0,69)
  ctx.restore()

  ctx.save()
  ctx.translate(80,103)
  ctx.rotate(-.18)
  ctx.strokeStyle=ctx.fillStyle=ink
  ctx.globalAlpha=.9
  ctx.lineWidth=4
  for(const y of [-22,-6,10,26]){
    ctx.beginPath()
    ctx.moveTo(66,y)
    ctx.bezierCurveTo(90,y-23,115,y+23,149,y)
    ctx.stroke()
  }
  for(const r of [68,59]){
    ctx.beginPath()
    ctx.arc(0,0,r,0,Math.PI*2)
    ctx.stroke()
    ctx.lineWidth=2
  }
  ctx.textAlign='center'
  ctx.font=display(31)
  ctx.fillText('KM '+station.km,0,11)
  for(const y of [-22,22]){
    ctx.fillRect(-51,y-1,102,2)
    circle(0,1.75*y,5)
  }
  ctx.restore()
}

// Only the two pieces of artwork and public station text go into the PNG.
export async function postcardPng(photo:HTMLCanvasElement,stamp:HTMLCanvasElement,station:Station){
  const card=document.createElement('canvas')
  card.width=1200
  card.height=630
  const ctx=card.getContext('2d')!
  ctx.fillStyle=paper
  ctx.fillRect(0,0,1200,630)
  ctx.drawImage(photo,0,0)
  ctx.drawImage(stamp,875,377)
  ctx.fillStyle='#bf391f'
  ctx.font=display(30)
  ctx.fillText('NARVIK OR BUST',44,408)
  ctx.fillStyle=ink
  ctx.font=display(86)
  ctx.fillText(station.name.toUpperCase(),42,480,795)
  ctx.font='32px "DM Sans Variable", sans-serif'
  // Balance two lines so the punchline never collides with the stamp or trim.
  const words=station.joke.split(' ')
  let lines=[station.joke]
  let widest=ctx.measureText(station.joke).width
  if(widest>795){
    for(let i=1;i<words.length;i++){
      const pair=[words.slice(0,i).join(' '),words.slice(i).join(' ')]
      const width=Math.max(...pair.map(line=>ctx.measureText(line).width))
      if(width<widest){widest=width;lines=pair}
    }
  }
  lines.forEach((line,i)=>ctx.fillText(line,44,534+i*42,795))
  ctx.transform(1,0,-.7,1,0,0)
  for(let x=400;x<1680;x+=40){
    ctx.fillStyle=x%80===0?ink:'#bf391f'
    ctx.fillRect(x,616,24,14)
  }
  return new Promise<Blob>((resolve,reject)=>card.toBlob(blob=>{
    if(blob)resolve(blob)
    else reject(Error('No PNG generated'))
  },'image/png'))
}
