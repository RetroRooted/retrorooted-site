'use strict';
const status=document.getElementById('copy-status');
let resetTimer;
for(const button of document.querySelectorAll('button[data-copy]')){
  button.hidden=false;
  button.addEventListener('click',async()=>{
    const value=button.dataset.copy;
    let copied=false;
    try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);copied=true;}}catch{}
    if(!copied){
      const text=document.createElement('textarea');
      text.value=value;text.readOnly=true;text.setAttribute('aria-label','Copy command');
      // The focusable fallback is removed immediately after the copy attempt.
      button.after(text);text.focus();text.select();text.setSelectionRange(0,value.length);
      try{copied=document.execCommand('copy')===true;}catch{}
      text.remove();button.focus();
    }
    clearTimeout(resetTimer);
    status.textContent=copied?'Copied '+value+' — paste it in Twitch chat.':'Could not copy automatically. Select '+value+' on this page, or type it in Twitch chat.';
    resetTimer=setTimeout(()=>{status.textContent='';},4500);
  });
}
