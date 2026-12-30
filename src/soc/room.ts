// The room is painted on a 512 × 144 pixel grid, back to front.
// No vector smoothing: every visible mark sits on a whole pixel.
const ink='#0d0d20', dark='#17152e', steel='#333253', edge='#616089'
const gold='#ffc451', glow='#ffed96', mint='#76ffe0', cyan='#35cbc9', red='#ff5260'
export type Mood = 'watch'|'alarm'|'fixed'|'cat'

// Night watch separates the city so weather can move between character frames.
// Station cases still paint the original single layer.
export type RoomLayer = {
  colour:(c:string)=>string, window:()=>void, desk:()=>void, pip:()=>void,
  leave:boolean, worried:boolean, typing:boolean, drinking:boolean, cheering:boolean,
}

export function drawRoom(ctx: CanvasRenderingContext2D, tick: number, mood: Mood, secured: boolean[], layer?:RoomLayer) {
  let seed=91
  const rand=(n:number)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
  function box(x:number,y:number,w:number,h:number,c:string) {
    ctx.fillStyle=layer?layer.colour(c):c
    ctx.fillRect(x,y,w,h)
  }
  function line(x:number,y:number,u:number,v:number,c:string,w=1) {
    const n=Math.max(Math.abs(u-x),Math.abs(v-y),1)
    for(let i=0;i<=n;i++) box(x+Math.round((u-x)*i/n),y+Math.round((v-y)*i/n),w,w,c)
  }
  function disc(x:number,y:number,r:number,c:string) {
    for(let j=-r;j<=r;j++){
      const width=Math.round(Math.sqrt(r*r-j*j))
      box(x-width,y+j,width*2+1,1,c)
    }
  }
  function halo(x:number,y:number,r:number,c:string) {
    if(layer) return
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00')
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  function sprite(x:number,y:number,rows:string[],colors:Record<string,string>,scale=1) {
    rows.forEach((row,j)=>[...row].forEach((p,i)=>{
      if (colors[p]) box(x+i*scale,y+j*scale,scale,scale,colors[p])
    }))
  }
  // The city, three planes of hills and a moon above the last train.
  const sky=['#171943','#222258','#2c2b71','#393788','#504699','#7352a3','#a561a6','#d9729f','#f79392','#ffba89']
  sky.forEach((c,i)=>box(0,i*8,512,8,c))
  for(let i=0;i<135;i++) {
    const x=rand(512),y=rand(52)
    box(x,y,1,1,i%4?'#858bd0':'#e2efff')
    if(i%14===0 && (tick+i)%26<11){box(x-1,y,3,1,'#d3edff');box(x,y-1,1,3,'#d3edff')}
  }
  halo(419,27,44,'#fdb0e752')
  disc(419,27,15,'#ffdbad');disc(420,26,14,'#fff4c9')
  for(const [x,y,r] of [[427,24,3],[414,17,2],[412,32,3],[418,34,1],[424,21,1]]) disc(x,y,r,'#ffe4b8')
  for(let i=0;i<30;i++){
    const x=rand(500),y=17+rand(46)
    for(let j=0;j<5;j++) box(x+rand(34),y+rand(4),rand(32)+3,1,sky[Math.min(9,Math.floor(y/8)+1)]+'a8')
  }
  for(let x=0;x<512;x++){
    const y=Math.floor(53+Math.sin(x*.055)*6+Math.sin(x*.17)*3)+rand(3)
    box(x,y,1,80,'#52488b')
  }
  for(let layer=0;layer<3;layer++) {
    for(let x=0;x<512;){
      const w=6+rand(12), y=52+layer*10-rand(17)
      const side=['#514886','#322e61','#1c1e43'][layer]
      box(x,y,w,50,side);box(x,y,2,40,['#7260a3','#524688','#333361'][layer])
      if (rand(2)) {box(x+3,y-3,w-5,3,side);box(x+5,y-6,1,6,side)}
      for(let a=x+2;a<x+w-1;a+=3)for(let b=y+2;b<88;b+=4){
        const l=rand(11)
        if(l<5) box(a,b,2,2,['#ffc777','#fc898a','#8da9fa','#706cd1','#b387dc'][l])
      }
      x+=w+1
    }
  }
  function tower(x:number,y:number) {
    line(x,y,x-9,71,dark,2);line(x,y,x+9,71,dark,2)
    for(let i=0;i<4;i++){
      const a=i*2+1,b=y+i*11
      line(x-a,b,x+a+2,b+11,'#272146')
      line(x+a,b,x-a-2,b+11,'#343055')
      box(x-a,b,2*a+2,2,dark)
    }
    box(x,y-9,1,16,dark);box(x-3,y,7,4,dark);box(x-6,y+14,13,3,dark)
    if(tick%14<8){box(x-1,y-10,3,2,red);halo(x,y-9,6,'#ff224aa0')}
  }
  tower(380,26);tower(186,20)
  box(0,85,512,9,ink)
  for(let x=1;x<512;x+=27) box(x,82,2,8,dark)
  box(0,82,512,1,dark)
  if(layer) layer.window()
  else {
    const train=534-((tick*3+64)%800)
    for(let j=0;j<4;j++){
      const x=train+j*43
      box(x,74,42,11,dark);box(x+1,73,40,1,'#edb7a7');box(x+1,74,40,8,'#877ca8')
      box(x+1,78,40,3,'#e18779')
      for(let i=0;i<8;i++) {box(x+2+5*i,75,4,4,'#423964');box(x+2+5*i,76,3,2,glow)}
    }
    box(train,81,3,1,glow);halo(train,81,9,'#ffb7838a')
  }
  // Window reveals, wall panels and the cable runs above the workstation.
  for(const x of [124,206,301,351,447,502]){
    box(x,0,7,97,ink);box(x+1,0,3,96,'#292344');box(x,0,1,96,'#503e6a')
    box(x,57,7,1,'#65537e')
  }
  box(119,0,393,5,dark);box(119,5,393,2,ink)
  box(0,89,512,11,ink);box(0,89,512,2,'#473b67')
  box(0,0,126,120,ink);box(0,0,120,99,'#292341')
  for(let x=6;x<120;x+=22){box(x,3,1,95,steel);box(x+1,3,1,95,dark)}
  for(let y=0;y<5;y++){
    const start=66+y*5
    for(let x=0;x<112;x++) {
      const top=Math.round((15+y*2)*Math.sin(x*Math.PI/111))-y*2
      box(x+start,top,2,2,ink)
    }
  }
  for(let x=313;x<429;x++){
    box(x,Math.round(11*Math.sin((x-313)/116*Math.PI))-4,1,2,ink)
  }
  // The server rack has a separate light for each of the six crews.
  box(0,3,67,140,ink);box(0,4,64,126,'#343252');box(0,6,63,120,'#201e3c')
  for(let i=0;i<7;i++){
    const y=9+17*i
    box(2,y,58,16,ink);box(3,y,56,1,edge);box(4,y+1,54,12,steel);box(6,y+3,50,9,dark)
    for(let x=8;x<=26;x+=3) box(x,y+4,2,6,ink)
    for(let a=0;a<5;a++)for(let b=0;b<2;b++){
      const c=rand(4)
      box(32+a*4,y+5+b*3,2,1,(tick+3*a+5*b+i)%13<3?ink:[gold,mint,red,'#8fb8ff'][c])
    }
    box(54,y+4,2,7,secured[i]?mint:i===6?gold:'#5670af')
  }
  for(let x=65;x<=116;x+=51) {box(x,0,4,100,dark);box(x,0,1,100,edge)}
  // Little wall sign.
  box(74,23,37,34,ink);box(75,24,35,31,'#524165');box(77,26,31,27,dark)
  sprite(84,29,['....####','...####.','..####..','.####...','########','..#####.','...###..','..###...','..##....','.##.....','.#......'],{'#':gold},2)
  halo(92,39,24,'#ff793139')
  // Real desk depth, bevelled drawers and the footwell.
  box(0,102,512,42,ink);box(64,106,431,38,dark)
  for(const x of [76,355,436]) {
    box(x,108,73,36,ink)
    for(let i=0;i<2;i++){
      const y=112+17*i
      box(x+2,y,69,15,'#2f2945');box(x+2,y,69,1,'#594053')
      box(x+25,y+5,22,5,dark);box(x+26,y+5,20,2,'#846064')
    }
  }
  for(let j=0;j<7;j++){
    for(let i=0;i<100;i++)box(248+i,107+Math.round((10+j*4)*Math.sin(i*Math.PI/99)),2,2,j%2?'#312547':ink)
  }
  box(39,93,473,18,ink);box(41,94,471,11,'#7b4961')
  for(let i=0;i<70;i++)box(42+rand(470),95+rand(9),4+rand(28),1,'#945469')
  box(41,105,471,2,'#b9786c');box(41,107,471,2,'#5a344b')
  function plant(x:number,y:number){
    box(x-8,y-10,17,10,'#a45550');box(x-5,y-9,8,9,'#d97e57');box(x-10,y-13,21,5,ink);box(x-9,y-12,19,3,'#ffad70')
    for(let j=0;j<16;j++){
      const a=rand(31)-15,b=-rand(16)-18
      const c=['#235569','#3e9583','#68be86','#479d8a'][j%4]
      line(x,y-13,x+a,y+b,c,2)
      line(x+a,y+b,x+a+Math.sign(a)*4,y+b+4,c,3)
      box(x+a,y+b,3,1,'#93d98f')
    }
  }
  plant(89,97)
  // Three CRTs. Their green phosphor has a one-pixel line pitch.
  function monitor(x:number,y:number,w:number,h:number) {
    const cx=x+Math.floor(w/2)
    box(cx-8,y+h,16,96-y-h,ink);box(cx-5,y+h,10,96-y-h,steel)
    box(cx-17,94,34,3,ink);box(cx-15,94,30,1,edge)
    box(x,y+3,w,h-4,ink);box(x+3,y,w-6,h,ink)
    box(x+1,y+2,w-2,h-5,steel);box(x+3,y+1,w-6,2,edge)
    box(x+4,y+4,w-8,h-11,ink)
    box(x+6,y+6,w-12,h-15,'#0e3444')
    for(let i=7;i<h-9;i+=2) box(x+6,y+i,w-12,1,'#0b293b')
    box(x+w-12,y+h-5,3,1,mint);box(x+w-17,y+h-5,3,1,ink)
    box(x+9,y+7,w-18,1,'#21737a')
    for(let i=0;i<5;i++)box(x+6+i*3,y+h-5,2,1,dark)
  }
  monitor(134,41,66,49);monitor(201,20,102,66);monitor(304,38,66,52)
  for(let i=0;i<9;i++){
    const y=51+i*3
    box(144,y,3,1,i%3===0?gold:mint)
    box(150,y,rand(21)+7,1,i%3===1?'#30a89c':'#7ad0cf')
    box(180,y,rand(9)+1,1,i%2===0?mint:'#3e8094')
  }
  box(144,78,4,2,tick%9<5?glow:dark)
  for(let x=314;x<360;x++){
    const y=54+Math.round(Math.sin(x*.45+tick*.3)*3)
    box(x,y,1,2,mint)
    if(x%4===0) {const h=5+Math.round(4*Math.sin(x*2.3+tick*.18));box(x,76-h,3,h,x%8?cyan:'#6591d5')}
  }
  box(313,63,48,1,'#23758a');box(313,78,48,1,'#427098')
  const alarm=mood==='alarm'
  for(let x=209;x<295;x+=7) box(x,29,1,46,'#144858')
  for(let y=30;y<77;y+=7) box(208,y,88,1,'#144858')
  const points=[[216,42],[226,60],[240,35],[272,57],[282,36],[286,62]]
  points.forEach(([x,y],i)=>{
    const [a,b]=points[(i+1)%6]
    line(x,y,a,b,'#2e9f9f')
    line(x,y,251,52,'#2e9f9f')
  })
  points.forEach(([x,y],i)=>{
    const c=secured[i]?mint:i%3?gold:red
    box(x-3,y-3,7,7,'#12263f');box(x-2,y-2,5,5,c);box(x-1,y-1,3,3,'#153951')
    if((tick+i*2)%13<6)box(x,y,1,1,glow)
    halo(x,y,7,c+'42')
  })
  disc(257,45,12,alarm?'#381d30':'#0c3642')
  sprite(244,32,[
    '.....###.....','..####.####..','###.......###','##.........##','##.........##',
    '##.........##','##.........##','##.........##','.##.......##.','..##.....##..',
    '...##...##...','....##.##....','.....###.....',
  ],{'#':alarm?'#ff6666':mint},2)
  sprite(250,39,alarm?['..###..','..###..','..###..','...#...','.......','..###..']:['......#','.....##','....##.','#..##..','####...','.##....'],{'#':alarm?gold:mint},2)
  halo(251,53,59,alarm?'#ff415729':'#27f8dd32')
  box(309,78,11,11,'#faaf63');box(310,79,10,2,'#ffdd8b');box(311,83,6,1,'#b57455')
  box(183,82,10,7,'#e68e9e');box(184,82,9,1,'#ffd0a1')
  // A small beacon and a bulky terminal keyboard.
  box(275,17,17,3,ink);box(277,11,13,6,'#77263e');box(279,9,9,3,'#ab3850')
  if(alarm && tick%10<6){box(278,11,11,6,red);box(280,10,7,3,'#ffd6ad');halo(284,13,20,'#ff372eaa')}
  else box(280,11,2,4,'#f56b66')
  box(229,96,66,8,ink);box(230,96,64,6,'#484568')
  for(let i=0;i<18;i++)for(let j=0;j<3;j++)box(232+3*i,97+j*2,2,1,(i+j+tick)%8===0?mint:'#989bbb')
  box(301,98,9,5,ink);box(303,97,6,4,'#8d7993')
  // Tea, paperwork, a gooseneck lamp and a dozing cat.
  box(322,87,14,9,'#d27a56');box(326,87,10,10,'#ffc96e');box(322,86,14,2,glow)
  box(324,86,10,1,'#76434b');box(336,88,3,6,gold);box(336,89,2,3,ink)
  for(let i=0;i<9;i++)box(328+Math.round(Math.sin((i+tick)*.6)),83-i,2,1,'#ffe5c98c')
  for(let j=0;j<4;j++){
    const x=383+rand(5),y=96-j*4
    box(x,y,37,4,ink);box(x+2,y,32,3,j%2?'#df926d':'#75668b');box(x+4,y+1,30,1,'#ffe3aa')
  }
  line(469,95,483,56,ink,4);line(483,56,455,34,ink,4)
  line(469,95,483,56,'#73526b');line(483,56,455,34,'#73526b')
  disc(485,57,5,ink);disc(485,57,2,edge);box(456,94,32,4,ink)
  line(456,35,447,42,ink,5)
  for(let j=0;j<10;j++){
    box(440-j,41+j,13+j,1,'#cc5845')
    box(442-j,41+j,4,1,'#ff9860')
  }
  box(430,51,24,3,'#ffd78a');box(437,53,10,2,glow)
  if(!layer) for(let j=0;j<48;j++)box(431-j,54+j,22+j+Math.floor(j/3),1,'#ff983922')
  halo(441,55,46,'#ff924f60')
  const p=mood==='cat'
  if(layer) layer.desk()
  else {
    const tail=Math.round(Math.sin(tick*.3)*2)
    line(411,80,417,79,'#a44a42',4);line(417,79,420,74+tail,'#ffad5d',3)
    sprite(379,p?66:69,[
      'k....k............','ko..ok...kkkkk....','kyooykkkkooyyokk..','koooooooooyooyook.',
      'koooooyyyyyooyook.','koyyyyyooyyyooook.','.khhhhhhyhhhhhkk..','..kkkkkkkkkkkk....'
    ],{k:ink,o:'#da7049',y:'#ffa955',h:'#ffd88d'},2)
    box(382,79-(p?4:0),p?2:3,p?3:1,ink);box(389,79-(p?4:0),p?2:3,p?3:1,ink)
  }
  // A pair of plates waits on the desk.
  for(const x of [104,113,125,135]) {
    box(x,87,6,15,ink);box(x+1,88,4,12,steel);box(x+1,89,3,1,edge)
  }
  box(103,93,38,3,'#8e8aa4');box(111,86,6,16,dark);box(125,86,6,16,dark)
  // Return the foreground pass so Night watch can reuse the same room
  // without repainting thousands of static pixels for every character pose.
  if(!layer) analyst(tick)
  return analyst
  function analyst(tick:number) {
    // Pip wears an oversized flight jacket and radio headset.
    ctx.save()
    ctx.translate(-24,0)
    const up=tick%24<9?1:0
    const hair={k:ink,n:'#322037',s:'#763845',b:'#b54b38',r:'#ed753c',g:'#ffad53',h:'#ffe594',d:'#cf7051',f:'#ffbc78',l:'#ffdaa0',c:cyan,w:mint,t:'#45658a',m:'#1b3457',a:'#9fa5bd'}
    const bob=layer?.cheering?4+up*3:mood==='fixed'?3:up
    const hand=(!layer||layer.typing)&&tick%5<2?1:0
    if(!layer?.leave) {
      // far hand
      line(247,93,258,101,ink,8);box(258,99-hand,12,5,ink);box(260,98-hand,8,4,'#ffa26c')
      // jacket and arms
      sprite(190,85-bob,[
        '.......kkkkkkkkkk...........','.....kkbbrggggrrbkk.........','....kbrrgggggggrrbbkk.......',
        '...kbbrggggggrrrbbrrgk......','..kbbsbbrrrrrbssbrrrghk.....','..ksrbssbbbbbssrrrggrghk....',
        '.ksrrbbssssssbrrrgggrgrk....','.kbrgbbrrbrrbbbsbrrrgrbbk...','.kbrbssbbbbssssksbbrgrrbk...',
        'kbrbsmmmmmmmmmmkkssbrrrbk...','ksbsmtttttttttmkksbrrrggrkkk','kssmtmmmmmmmmmmkksbrggggggrb',
        'kmmmtmmmmmmmmmmkkbsbrrrrrrrb','kmmmtmmmmmmmmmmmkkbsbbbbbbss','kmmmmmmmmmmmmmmmnkksssssssss',
        'kmmmmmmmmmmmmmmmnk.kkkkkkkkk',
      ],hair,3)
      if(!layer?.drinking&&!layer?.cheering) {
        line(270,118-bob,284,107+hand,ink,10);line(270,118-bob,284,107+hand,'#f4894a',7)
        box(281,103+hand,11,10,ink);box(283,103+hand,9,7,'#cc7851')
        box(285,100+hand,13,7,'#ffb477');box(288,99+hand,12,4,'#ffdc96')
      }
      // side profile with a bright edge facing the monitors
      const head=49-bob
      sprite(189,head,[
        '.......kk.....kk........','...kkk.kbkkkkkgrkk......','...kbbkbbrggggrrrrkkk...',
        '....kbbrgggggggggggrk...','..kkbbrgrrrrggrgggrgkk..','.kbbrgrrbbrrbbrrrgggghk.',
        '..kbrrbbbrrrbbbrrrrrkkk.','.kbbrbbbbbbbbbbbbrrgk...','kkbbrbbbsbbbbbbbbrrrkk..',
        '.kbrbbssssbbbbbbrbbrrhk.','.kbbbsssbbsbbbbbrdbkkk..','kbbsbsbbssssbbbsbdfllk..',
        '.kbsbbssssssbsssdffflk..','.ksssssssssssssdfffflk..','..kbsssnsnsssssdffffflk.',
        '.kkssnnnnnnsssdddffflkk.','..ksnnsnnnnnsddddffflk..','...knknnnnnnsdddddfflk..',
        '....k.knnnnnkddddfflk...','.......kkksdkkkddkkk....','.........kkdffkkk.......'
      ],hair,3)
      if(layer?.worried) line(246,head+32,252,head+35,ink,2)
      else box(248,head+34,6,2,ink)
      box(249,head+38,4,tick%35===2?1:7,ink)
      box(244,head+46,5,2,'#ee8968')
      box(254,head+38,1,6,mint)
      // Headband, pads, ear cup and microphone boom.
      for(let j=0;j<13;j++){
        const x=212+Math.round((j-12)**2*.1)
        box(x,head+7+2*j,10,3,ink);box(x+2,head+7+2*j,6,2,'#415677');box(x+6,head+7+2*j,2,2,'#9db7c4')
      }
      disc(220,head+37,14,ink);disc(219,head+36,11,'#456486');disc(219,head+37,9,'#182c4b')
      disc(219,head+37,7,cyan);disc(219,head+37,5,'#173751')
      box(216,head+36,6,2,mint);box(218,head+34,2,6,mint)
      line(230,head+42,241,head+51,ink,2);box(241,head+51,12,2,ink);box(251,head+49,6,5,ink)
      box(254,head+49,2,1,mint)
      if(layer?.drinking || layer?.cheering) {
        const x=layer.drinking?273:281
        const y=layer.drinking?100-bob:92-bob-up*4
        line(267,117-bob,x,y,ink,12)
        line(269,117-bob,x+2,y+2,'#cc7851',8)
        line(271,117-bob,x+3,y+3,'#f4894a',4)
        box(x-1,y-5,14,12,ink);box(x+1,y-3,10,8,'#ffb477')
        box(x+1,y-3,10,2,'#ffdc96')
        if(layer.cheering) box(x-3,y-9,5,9,'#ffdc96')
        else layer.pip()
      }
    }
    // The back of the chair.
    box(171,112,65,32,ink);box(175,108,56,5,ink);box(174,114,58,30,'#273152')
    box(176,111,53,3,'#566183');box(176,115,53,29,'#1a1e39');box(229,115,3,29,'#15162b')
    for(let i=0;i<3;i++)box(182,120+6*i,38,2,'#282b49')
    box(180,143,40,1,ink)
    ctx.restore()
    if (!layer && (p || mood==='fixed')) {
      sprite(p?389:173,(p?44:22)-up,[
        '.##.##.','#hh####','#h#####','.#####.','..###..','...#...'
      ],{'#':'#ff6479',h:'#ffd6ab'},3)
    }
  }
}
