export function shareableFile(png:Blob,filename:string) {
  try {
    if(typeof navigator.share!=='function' || typeof navigator.canShare!=='function') return null
    const file=new File([png],filename,{type:'image/png'})
    return navigator.canShare({files:[file]}) ? file : null
  } catch { return null }
}

export function savePng(png:Blob,filename:string){
  const link=document.createElement('a')
  link.download=filename
  const url=URL.createObjectURL(png)
  // Give the browser time to start the download even if the original view closes.
  window.setTimeout(()=>URL.revokeObjectURL(url),30000)
  link.href=url
  link.click()
}
