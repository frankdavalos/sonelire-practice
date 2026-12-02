/* Help: the guide (HOW_TO_USE.md) and the changelog (CHANGELOG.md) rendered from their markdown, which stays the single source. */
(function () {
  'use strict';
  const $=id=>document.getElementById(id);
  function show(target,html){target.innerHTML=html;target.removeAttribute('aria-busy');}
  async function load(file){const r=await fetch(file);if(!r.ok)throw Error(`${file}: ${r.status}`);return r.text();}
  /* GitHub's heading anchors, so the guide's own #links work here as they do on GitHub; a repeated heading gets -1, -2. */
  const slug=text=>text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu,'').replace(/\s/g,'-');
  function anchor(target){
    const seen=new Map();
    for(const h of target.querySelectorAll('h1,h2,h3,h4,h5,h6')){const s=slug(h.textContent),n=seen.get(s)??0;seen.set(s,n+1);h.id=n?`${s}-${n}`:s;}
  }
  /* Wide tables scroll sideways inside their own box instead of widening the page. */
  function wrapTables(target){
    for(const t of target.querySelectorAll('table')){const box=document.createElement('div');box.className='table-scroll';t.replaceWith(box);box.append(t);}
  }
  /* A relative link names a file in the repository, which is not published: send it to the repository instead. */
  const repository='https://github.com/frankdavalos/sonelire-practice/blob/main/';
  function pointToRepository(target){
    for(const a of target.querySelectorAll('a[href]'))if(!/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(a.getAttribute('href')))a.setAttribute('href',repository+a.getAttribute('href'));
  }
  const failed=what=>`<p class="notice">${what} could not load. Reload the page to try again.</p>`;
  /* The sections arrive after the page has loaded, so the browser has not scrolled to the address's section yet. */
  function scrollToAddress(){
    let id='';try{id=decodeURIComponent(location.hash.slice(1))}catch(e){/* a malformed address names no section */}
    if(id)document.getElementById(id)?.scrollIntoView();
  }
  load('HOW_TO_USE.md').then(guide=>{
    show($('guide'),marked.parse(guide));
    anchor($('guide'));pointToRepository($('guide'));wrapTables($('guide'));
    scrollToAddress();
  }).catch(()=>show($('guide'),failed('The guide')));
  load('CHANGELOG.md').then(changelog=>{
    /* The changelog's own title gives way to the What's new heading, and its versions become headings inside that section. */
    const underWhatsNew=new marked.Marked({walkTokens:t=>{if(t.type==='heading')t.depth++}});
    show($('changes'),underWhatsNew.parse(changelog.replace(/^# .*\n+/,'')));
    pointToRepository($('changes'));
  }).catch(()=>show($('changes'),failed('What\'s new')));
})();
