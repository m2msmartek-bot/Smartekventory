// smartekventory.calculator.ui: gleichursprüngliche Theme-Übernahme, ohne Datenzugriff.
(() => {
  const root=document.documentElement,embedded=window.self!==window.top;
  root.classList.toggle('embedded',embedded);
  const modes=[['','automatisch'],['light','hell'],['dark','dunkel']];
  function current(){
    if(embedded){try{return parent.document.documentElement.getAttribute('data-theme')||'';}catch{}}
    try{return localStorage.getItem('smk_theme')||'';}catch{return '';}
  }
  function apply(mode){
    if(!modes.some(item=>item[0]===mode))mode='';
    if(mode)root.setAttribute('data-theme',mode);else root.removeAttribute('data-theme');
    const button=document.getElementById('calculator-theme');if(button)button.textContent='Ansicht: '+modes.find(item=>item[0]===mode)[1];
  }
  apply(current());
  window.addEventListener('storage',event=>{if(event.key==='smk_theme'||event.key===null)apply(current());});
  if(embedded){try{new MutationObserver(()=>apply(current())).observe(parent.document.documentElement,{attributes:true,attributeFilter:['data-theme']});}catch{}}
  document.addEventListener('DOMContentLoaded',()=>{
    apply(current());
    document.getElementById('calculator-theme').addEventListener('click',()=>{
      const index=modes.findIndex(item=>item[0]===(root.getAttribute('data-theme')||'')),mode=modes[(index+1)%modes.length][0];
      try{if(mode)localStorage.setItem('smk_theme',mode);else localStorage.removeItem('smk_theme');}catch{}
      apply(mode);
    });
  });
})();
