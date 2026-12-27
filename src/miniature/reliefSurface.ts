// Signed heights describe the material. Only the magnitude contributes to
// elevation. Interpolate on the same NW–SE diagonal used to paint each cell.
export function reliefSurface(grid:number[][],halfWidth:number,halfDepth:number) {
  const rows=grid.length-1,columns=grid[0].length-1
  return (x:number,z:number)=>{
    if(Math.abs(x)>halfWidth||Math.abs(z)>halfDepth)return
    const u=(x/halfWidth+1)*columns/2,v=(z/halfDepth+1)*rows/2
    const i=Math.min(columns-1,Math.floor(u)),j=Math.min(rows-1,Math.floor(v))
    const a=grid[j][i],d=grid[j+1][i+1]
    const s=u-i,t=v-j
    const c=s>t?grid[j][i+1]:grid[j+1][i]
    const lake=Number(a<=0)+Number(d<=0)+Number(c<=0)>=2
    const y=Math.abs(a)*(1-Math.max(s,t))+Math.abs(c)*Math.abs(s-t)+Math.abs(d)*Math.min(s,t)
    return lake?-y:y
  }
}

export function modelHeight(y:number,vertical:number) {
  // Avoid suggesting survey precision on an interpolated, smoothed model.
  return Math.round(Math.max(0,y)/vertical/10)*10
}

export function mapBounds(width:number,height:number,all:boolean,lens:{zoom:number,x:number,y:number},localMinSpan=215){
  const aspect=width/height
  const span=(all?Math.max(231,206/aspect):Math.max(localMinSpan,265/aspect))/lens.zoom
  const {x,y}=lens
  return {
    left:(-.5-x)*span*aspect,right:(.5-x)*span*aspect,
    top:(.5+y)*span,bottom:(-.5+y)*span,
  }
}
