/* The footer and error panel on the main page and the companion: Report a problem as an email carrying the release and browser,
   and the running version from release.json, which the deploy writes. Without release.json the footer shows no version
   and a Problem report says release unknown. */
(function () {
  'use strict';
  const P=globalThis.SonelireProblemReport,footer=document.querySelector('footer[data-page]');
  let release=null;
  const details=error=>P.details({error,release,userAgent:navigator.userAgent,page:footer.dataset.page});
  /* Each Report a problem link and the error it reports (null for the footer's); their emails are rewritten when the release loads. */
  const reports=new Map();
  const updateReport=(link,error)=>{link.href=P.reportUrl(details(error))};
  function report(link,error){reports.set(link,error);updateReport(link,error);return link;}
  report(document.getElementById('reportProblem'),null);
  function show(loaded){
    release=loaded;
    reports.forEach((error,link)=>updateReport(link,error));
    const version=document.getElementById('version');
    version.hidden=!release;
    if(release)version.textContent=`Version ${release.version}`;
  }
  show(null);
  fetch('release.json').then(r=>{if(!r.ok)throw Error(`release.json: ${r.status}`);return r.json()})
    .then(r=>{if(typeof r?.version==='string'&&typeof r.commit==='string')show(r)}).catch(()=>{});

  /* The error panel: on an uncaught error or unhandled rejection, a calm message with Copy details, Report a problem and Reload.
     It shows the first error until it is closed, never touches saved data, and leaves the event alone, so the browser and the tests still see it. */
  function element(tag,props,...children){const e=Object.assign(document.createElement(tag),props);e.append(...children);return e;}
  let shown=false;
  function showErrorPanel(error){
    if(shown)return;
    shown=true;
    const status=element('p',{className:'muted',role:'status'}),link=report(element('a',{textContent:'Report a problem'}),error);
    const manual=element('textarea',{readOnly:true,hidden:true,ariaLabel:'Problem report details',spellcheck:false});
    const copy=element('button',{type:'button',className:'primary',textContent:'Copy details',onclick:async()=>{
      const text=details(error);
      try{await navigator.clipboard.writeText(text);status.textContent='Copied';}
      catch(e){manual.value=text;manual.hidden=false;manual.focus();manual.select();status.textContent='Select and copy the details by hand.';}
    }});
    const panel=element('dialog',{id:'errorPanel'},
      element('h2',{id:'errorTitle',textContent:'Something went wrong — your saved results are safe'}),
      element('p',{textContent:'Reload to carry on. To tell us what happened, copy the details or report the problem by email.'}),
      element('div',{className:'row'},copy,link,
        element('button',{type:'button',textContent:'Reload',onclick:()=>location.reload()})),
      status,manual);
    panel.setAttribute('aria-labelledby','errorTitle');
    panel.onclose=()=>{panel.remove();reports.delete(link);shown=false;};
    document.body.append(panel);
    panel.showModal();
  }
  /* While the panel is up, keys reach only it and the browser, never the page behind, whose shortcuts can save an Unfinished check. */
  addEventListener('keydown',e=>{if(shown)e.stopImmediatePropagation()},true);
  addEventListener('error',e=>showErrorPanel(e.error));
  addEventListener('unhandledrejection',e=>showErrorPanel(e.reason));
})();
