/* Sonelire Sound pictures: each letter's keyword pictures up to a Learner's Sound level (CONTEXT.md),
   and each Learner's Sound picture settings, stored under Storage.PICTURES_KEY (docs/adr/0005).
   The word list is sound-pictures.json; the page loads it and passes it in. */
(function (root) {
  'use strict';
  const R=root.SonelireResults||(typeof require==='function'&&(require('./results.js'),root.SonelireResults));
  const levels=Object.freeze([1,2,3]);
  const imagePath=p=>`assets/sound-pictures/${p.id}.png`;
  /* The letter's pictures at or below the level, in word-list order (which runs easiest level first). */
  function forLetter(list,letter,level){
    const l=String(letter).toLowerCase();
    return list.pictures.filter(p=>p.letter===l&&p.level<=level);
  }
  /* "b[o]n[e]" → b, o (sound), n, e (sound). */
  function parts(p){
    return [...p.marked.matchAll(/\[([^\]]+)\]|([^[]+)/g)].map(m=>m[1]!==undefined?{text:m[1],sound:true}:{text:m[2],sound:false});
  }
  const fresh=()=>({on:false,level:1});
  function defaults(){return Object.fromEntries(R.learners.map(l=>[l,fresh()]));}
  /* Nothing saved, an unknown version or unreadable text gives the defaults, Learner by Learner.
     Throws when storage is unavailable. */
  function load(adapter){
    const text=adapter.read(),settings=defaults();
    let saved;try{saved=JSON.parse(text)}catch(e){return settings}
    if(saved?.version!==1)return settings;
    for(const l of R.learners){
      const s=saved.learners?.[l];
      if(typeof s?.on==='boolean'&&levels.includes(s.level))settings[l]={on:s.on,level:s.level};
    }
    return settings;
  }
  /* Returns the text written; write errors propagate. */
  function save(adapter,settings){const text=JSON.stringify({version:1,learners:settings});adapter.write(text);return text;}
  root.SonelireSoundPictures=Object.freeze({levels,imagePath,forLetter,parts,defaults,load,save});
})(globalThis);
