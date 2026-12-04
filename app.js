'use strict';
let game = new CardGame();
let opening = false;
const $ = id => document.getElementById(id);
const labels = {orange:'ULTRA RARE',gold:'GOLD',purple:'PURPLE',blue:'BLUE',common:'COMMON'};
const cardName = card => card.pokemonName || `Pokémon #${String(card.pokemonId).padStart(3,'0')}`;
function art(card) {
  const gold = card.rarity === 'gold' || card.rarity === 'orange', purple = card.rarity === 'purple';
  const color = card.rarity === 'orange' ? '#ffc18b' : gold ? '#f8d889' : purple ? '#cfacff' : card.rarity === 'blue' ? '#9ed9ee' : '#a6c9ba';
  const wings = gold || purple ? '<path d="M89 115 Q20 25 17 86 Q12 128 86 147 M111 115 Q180 25 183 86 Q188 128 114 147" fill="'+color+'" opacity=".65"/><path d="M55 100L31 77M145 100L169 77" stroke="#fff" opacity=".4"/>' : '<path d="M88 88 Q48 36 46 84 Q45 110 79 118 M112 88 Q152 36 154 84 Q155 110 121 118" fill="'+color+'" opacity=".8"/>';
  return '<svg class="card-art" viewBox="0 0 200 190" aria-hidden="true"><circle cx="100" cy="96" r="68" fill="none" stroke="'+color+'" opacity=".25"/><circle cx="100" cy="96" r="57" fill="none" stroke="'+color+'" opacity=".13"/><path d="M22 43l3 8 8 3-8 3-3 8-3-8-8-3 8-3M173 28l2 6 6 2-6 2-2 6-2-6-6-2 6-2M169 145l3 8 8 3-8 3-3 8-3-8-8-3 8-3" fill="'+color+'" opacity=".8"/>'+wings+'<ellipse cx="100" cy="166" rx="45" ry="9" fill="#000" opacity=".2"/><path d="M63 132Q62 90 78 77L72 48 96 68Q105 64 113 70L137 48 130 84Q144 105 137 133Q128 161 100 161Q74 160 63 132" fill="'+color+'"/><path d="M76 124Q99 105 126 124Q127 148 101 150Q77 148 76 124" fill="#fff" opacity=".22"/><ellipse cx="83" cy="104" rx="5" ry="7" fill="#1a2436"/><ellipse cx="117" cy="104" rx="5" ry="7" fill="#1a2436"/><circle cx="85" cy="102" r="1.7" fill="white"/><circle cx="119" cy="102" r="1.7" fill="white"/><path d="M95 118Q100 123 105 118" fill="none" stroke="#344057" stroke-width="2" stroke-linecap="round"/>'+(gold?'<path d="M84 58L80 37 94 47 101 28 109 47 123 37 117 61Z" fill="#f4bf4c" stroke="#ffedb3"/>':'')+'</svg>';
}
// Cache API metadata locally and deduplicate requests when collection/table share a card.
const pokemonRequests=new Map();
function safeSprite(value){
  try{const url=new URL(value);return url.protocol==='https:'&&url.hostname==='raw.githubusercontent.com'&&url.pathname.startsWith('/PokeAPI/sprites/')?url.href:null;}catch{return null;}
}
function cleanPokemon(data,id){
  const name=typeof data.name==='string'?data.name.slice(0,60).split('-').map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(' '):`Pokémon #${id}`;
  return {name,art:safeSprite(data.art),sprite:safeSprite(data.sprite)};
}
function getPokemon(id){
  if(pokemonRequests.has(id))return pokemonRequests.get(id);
  const key=`arcana-pokemon-v1-${id}`;
  try{const cached=JSON.parse(localStorage.getItem(key));if(cached&&cached.name&&cached.art){const result=Promise.resolve(cleanPokemon(cached,id));pokemonRequests.set(id,result);return result;}}catch{}
  const request=(async()=>{
    const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),6500);
    try{
      const response=await fetch(`https://pokeapi.co/api/v2/pokemon/${id}/`,{signal:controller.signal});
      if(!response.ok)throw new Error('Artwork unavailable');
      const data=await response.json();
      const result=cleanPokemon({name:data.name,art:data.sprites?.other?.['official-artwork']?.front_default,sprite:data.sprites?.front_default},id);
      try{localStorage.setItem(key,JSON.stringify(result));}catch{}
      return result;
    }finally{clearTimeout(timeout);}
  })();
  pokemonRequests.set(id,request);return request;
}
function artFrame(c){return `<span class="art-frame"><span class="fallback-art">${art(c)}</span><img class="pokemon-image" alt="" aria-hidden="true" decoding="async" referrerpolicy="no-referrer"></span>`;}
function hydrateArtwork(button,c){
  getPokemon(c.pokemonId).then(data=>{
    if(!button.isConnected)return;
    c.pokemonName=data.name;button.querySelector('.card-name').textContent=cardName(c);syncCard(button,c);
    const img=button.querySelector('.pokemon-image');const frame=button.querySelector('.art-frame');
    let triedSprite=false;
    img.onload=()=>frame.classList.add('has-art');
    img.onerror=()=>{if(!triedSprite&&data.sprite&&img.src!==data.sprite){triedSprite=true;img.src=data.sprite;}else{frame.classList.remove('has-art');img.removeAttribute('src');img.onerror=null;}};
    if(data.art||data.sprite)img.src=data.art||data.sprite;
  }).catch(()=>{/* Original vector art remains usable without network access. */});
}
function celebrate(button,c){
  document.querySelectorAll('.rare-fx').forEach(el=>el.remove());
  button.classList.add('rare-reveal');setTimeout(()=>button.classList.remove('rare-reveal'),1800);
  const fx=document.createElement('div');fx.className=`rare-fx rare-${c.rarity}`;fx.setAttribute('aria-hidden','true');
  const toast=document.createElement('div');toast.className='rare-toast';
  const icon=document.createElement('span');icon.textContent='✦';
  const title=document.createElement('strong');title.textContent=c.rarity==='orange'?'ULTRA RARE FOUND':'GOLD FOUND';
  const value=document.createElement('span');value.textContent=`${c.value} COINS`;
  toast.append(icon,title,value);fx.append(toast);
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    for(let i=0;i<20;i++){const star=document.createElement('i');star.textContent=i%3?'✦':'✧';star.style.setProperty('--angle',`${i*18}deg`);star.style.setProperty('--travel',`${100+(i%4)*35}px`);star.style.setProperty('--delay',`${(i%4)*.035}s`);fx.append(star);}
  }
  ($('collection-dialog').open?$('collection-dialog'):document.body).append(fx);
  setTimeout(()=>fx.remove(),1900);
}
function announce(message) { $('announcement').textContent=message; }
function makeCard(c, area) {
  const button=document.createElement('button');
  button.className=`card ${c.rarity}${c.revealed?' revealed':''}${c.sold?' sold':''}`;
  button.dataset.cardId=c.id;
  button.disabled=c.sold;
  button.setAttribute('aria-label',c.sold?'Sold':c.revealed?`${cardName(c)}, ${labels[c.rarity]}, ${c.value} coins. Click to sell`:`Card ${c.id+1}, face down. Click to reveal`);
  button.innerHTML=`<span class="card-inner"><span class="card-back" aria-hidden="${c.revealed}"><span class="sigil">✧</span><span class="back-brand">ARCANA</span><span class="back-hint">REVEAL</span></span><span class="card-front" aria-hidden="${!c.revealed}"><span class="card-head"><span>${labels[c.rarity]}</span><span>✦</span></span>${artFrame(c)}<span class="card-name"></span><span class="card-value">◈ ${c.value}</span><span class="sell-hint">CLICK TO SELL</span></span></span>`;
  button.querySelector('.card-name').textContent=cardName(c);
  hydrateArtwork(button,c);
  button.addEventListener('click',()=>{
    const result=game.interactById(c.id); if(!result)return;
    // Update this button in place so the flip animates and keyboard focus stays put.
    syncCard(button,c);
    // The same owned card can also appear in the other view.
    document.querySelectorAll(`[data-card-id="${c.id}"]`).forEach(el=>syncCard(el,c));
    announce(result==='sold'?`Sold for ${c.value} coins. Balance ${game.balance}.`:`${labels[c.rarity]}: ${cardName(c)}, ${c.value} coins.`);
    update();
    if(result==='revealed'&&(c.rarity==='gold'||c.rarity==='orange'))celebrate(button,c);
    if(result==='sold'&&area==='collection-cards'){
      button.remove(); updateCollectionEmpty();
      const next=$('collection-cards').querySelector('button');
      (next||$('close-collection')).focus({preventScroll:true});
    }
  });
  return button;
}
function syncCard(button,c) {
  button.classList.toggle('revealed',c.revealed); button.classList.toggle('sold',c.sold);button.disabled=c.sold;
  button.querySelector('.card-back').setAttribute('aria-hidden',String(c.revealed));
  button.querySelector('.card-front').setAttribute('aria-hidden',String(!c.revealed));
  button.setAttribute('aria-label',c.sold?'Sold':c.revealed?`${cardName(c)}, ${labels[c.rarity]}, ${c.value} coins. Click to sell`:`Card ${c.id+1}, face down. Click to reveal`);
}
function renderCards(area,cards) { $(area).replaceChildren(...cards.map(c=>makeCard(c,area))); }
function updateCollectionEmpty(){ $('empty-collection').hidden=game.owned.length>0; }
function updateSellButton(id,cards) {
  const sellable=cards.filter(c=>c.revealed&&!c.sold);
  const total=sellable.reduce((sum,c)=>sum+c.value,0);
  $(id).disabled=sellable.length===0;
  $(id).textContent=sellable.length?`Sell all · ${total} ◈`:'Sell all';
}
function sellAll(area) {
  const cards=area==='collection-cards'?game.owned:game.cards;
  const result=game.sellAll(cards.map(c=>c.id));
  if(!result.count)return;
  const byId=new Map(game.inventory.map(c=>[c.id,c]));
  document.querySelectorAll('[data-card-id]').forEach(el=>syncCard(el,byId.get(Number(el.dataset.cardId))));
  renderCards('collection-cards',game.owned);
  update();
  announce(`Sold ${result.count} cards for ${result.value} coins. Balance ${game.balance}.`);
  if(area==='collection-cards')$('close-collection').focus({preventScroll:true});
  else ($('next').disabled?$('collection'):$('next')).focus({preventScroll:true});
}
function update() {
  ['balance','packs','spent','earned'].forEach(key=>$(key).textContent=game[key]);
  const net=game.earned-game.spent;
  $('net').textContent=(net>0?'+':'')+net; $('net').className=net>0?'positive':net<0?'negative':'';
  $('collection-count').textContent=game.owned.length;
  $('sealed').hidden=game.packs>0; $('cards').hidden=game.packs===0;
  $('next').hidden=game.packs===0; $('next').disabled=opening||!game.canBuy;
  $('open-pack').disabled=opening||!game.canBuy;
  $('pack-index').textContent=game.packs?`PACK ${String(game.packs).padStart(2,'0')}`:'5 CARDS · 30 COINS';
  $('stage-title').textContent=game.packs?'Your latest pack.':'Your first pack.';
  $('instruction').textContent=!game.packs?'Start with 30 coins.':game.balance<30?(game.owned.length?'Reveal or sell cards to get more coins.':'Not enough coins. Reset to try again.'):'Click to reveal. Click again to sell.';
  updateCollectionEmpty();
  $('sell-all').hidden=game.packs===0;
  updateSellButton('sell-all',game.cards);
  updateSellButton('collection-sell-all',game.owned);
}
function buy(event) {
  if(opening||event.detail>1||!game.buy())return;
  opening=true; renderCards('cards',game.cards); update();
  announce(`Pack ${game.packs}. Balance ${game.balance}. Unsold cards are in Collection.`);
  $('cards').querySelector('button').focus({preventScroll:true});
  setTimeout(()=>{opening=false;update();},500);
}
$('sell-all').addEventListener('click',()=>sellAll('cards'));
$('collection-sell-all').addEventListener('click',()=>sellAll('collection-cards'));
$('open-pack').addEventListener('click',buy); $('next').addEventListener('click',buy);
$('collection').addEventListener('click',()=>{renderCards('collection-cards',game.owned);updateCollectionEmpty();$('collection-dialog').showModal();});
$('reset').addEventListener('click',()=>{document.querySelectorAll('.rare-fx').forEach(el=>el.remove());game=new CardGame();opening=false;$('cards').replaceChildren();$('collection-cards').replaceChildren();update();announce('Reset. Balance 30 coins.');$('open-pack').focus({preventScroll:true});});
$('debrief').addEventListener('click',()=>$('dialog').showModal());
$('close').addEventListener('click',()=>$('dialog').close());
$('close-collection').addEventListener('click',()=>$('collection-dialog').close());
for(const id of ['dialog','collection-dialog'])$(id).addEventListener('click',event=>{if(event.target!==$(id))return;const r=$(id).getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)$(id).close();});
update();
