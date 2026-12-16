export function createReadingTransition(dialog){
 let timer=null,resolvePending=null,count=0;
 function finish(ok){clearTimeout(timer);timer=null;const resolve=resolvePending;resolvePending=null;if(dialog.open)dialog.close();resolve?.(ok);}
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false);});
 dialog.addEventListener('close',()=>{if(resolvePending)finish(false);});
 dialog.querySelector('[data-skip-transition]').addEventListener('click',()=>finish(true));
 return {cancel(){finish(false);},show(){finish(false);if(matchMedia('(prefers-reduced-motion: reduce)').matches)return Promise.resolve(true);dialog.dataset.scene=count++%2?'vessel':'coins';return new Promise(resolve=>{resolvePending=resolve;dialog.showModal();timer=setTimeout(()=>finish(true),780);});}};
}
