'use strict';
let game = new CardGame();
let opening = false;
let selectedPool = 'standard';
const $ = id => document.getElementById(id);
const labels = Object.fromEntries(Object.entries(CardGame.rarities).map(([key,r])=>[key,r.label]));
const fmt = value => new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(value);
const rewardText = c => c.utility ? c.utility.debtRelief ? `Clear up to ${fmt(c.utility.debtRelief)} debt` : `${c.utility.standardPasses||c.utility.rarePasses} free ${c.utility.rarePasses?'rare':'standard'} pack${(c.utility.standardPasses||c.utility.rarePasses)>1?'s':''}` : `${fmt(c.value)} coins`;
const cardLabel = c => c.sold?'Sold':c.revealed?`${cardName(c)}, ${labels[c.rarity]}, ${rewardText(c)}. Click to sell`:`Card ${c.id+1}, face down. Click to reveal`;
const cardName = card => card.utility?.name || card.pokemonName || `Pokémon #${String(card.pokemonId).padStart(3,'0')}`;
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
function artFrame(c){
  if(c.utility)return `<span class="art-frame utility-art"><span>${c.utility.debtRelief?'◇':'⟳'}</span><small>${c.utility.debtRelief?'DEBT RELIEF':c.utility.rarePasses?'RARE REPLAY':'STANDARD REPLAY'}</small></span>`;
  return `<span class="art-frame"><span class="fallback-art">${art(c)}</span><img class="pokemon-image" alt="" aria-hidden="true" decoding="async" referrerpolicy="no-referrer"></span>`;
}
function hydrateArtwork(button,c){
  if(c.utility)return;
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
  const title=document.createElement('strong');title.textContent=c.utility?c.utility.name.toUpperCase():`${labels[c.rarity]} FOUND`;
  const value=document.createElement('span');value.textContent=rewardText(c).toUpperCase();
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
  button.setAttribute('aria-label',cardLabel(c));
  button.innerHTML=`<span class="card-inner"><span class="card-back" aria-hidden="${c.revealed}"><span class="sigil">✧</span><span class="back-brand">ARCANA</span><span class="back-hint">REVEAL</span></span><span class="card-front" aria-hidden="${!c.revealed}"><span class="card-head"><span>${labels[c.rarity]}</span><span>✦</span></span>${artFrame(c)}<span class="card-name"></span><span class="card-value${c.utility?' utility-value':''}">${c.utility?rewardText(c):`◈ ${fmt(c.value)}`}</span><span class="sell-hint">${c.utility?'SELL TO CLAIM':'CLICK TO SELL'}</span></span></span>`;
  button.querySelector('.card-name').textContent=cardName(c);
  hydrateArtwork(button,c);
  button.addEventListener('click',()=>{
    const result=game.interactById(c.id); if(!result)return;
    // Update this button in place so the flip animates and keyboard focus stays put.
    syncCard(button,c);
    // The same owned card can also appear in the other view.
    document.querySelectorAll(`[data-card-id="${c.id}"]`).forEach(el=>syncCard(el,c));
    announce(result==='sold'?saleSummary(game.lastSale):`${labels[c.rarity]}: ${cardName(c)}, ${rewardText(c)}.`);
    update();
    if(result==='revealed'&&(['gold','orange','mythic','prismatic'].includes(c.rarity)||c.utility))celebrate(button,c);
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
  button.setAttribute('aria-label',cardLabel(c));
}
function renderCards(area,cards) { $(area).replaceChildren(...cards.map(c=>makeCard(c,area))); }
function updateCollectionEmpty(){ $('empty-collection').hidden=game.owned.length>0; }
function updateSellButton(id,cards) {
  const sellable=cards.filter(c=>c.revealed&&!c.sold);
  const total=sellable.reduce((sum,c)=>sum+c.value,0);
  $(id).disabled=sellable.length===0;
  $(id).textContent=sellable.length?`Sell all · ${sellable.length}`:'Sell all';
  $(id).title=`Sell ${sellable.length} revealed cards for ${fmt(total)} coins plus any utility rewards`;
}
function sellAll(area) {
  const cards=area==='collection-cards'?game.owned:game.cards;
  const result=game.sellAll(cards.map(c=>c.id));
  if(!result.count)return;
  const byId=new Map(game.inventory.map(c=>[c.id,c]));
  document.querySelectorAll('[data-card-id]').forEach(el=>syncCard(el,byId.get(Number(el.dataset.cardId))));
  renderCards('collection-cards',game.owned);
  update();
  announce(saleSummary(result));
  if(area==='collection-cards')$('close-collection').focus({preventScroll:true});
  else ($('next').disabled?$('collection'):$('next')).focus({preventScroll:true});
}
function saleSummary(result){
  const parts=[`${result.count} sold`, `+${fmt(result.value)} coins`];
  if(result.standardPasses)parts.push(`+${result.standardPasses} standard free packs`);
  if(result.rarePasses)parts.push(`+${result.rarePasses} rare free packs`);
  if(result.debtCleared)parts.push(`${fmt(result.debtCleared)} debt cleared`);
  const message=parts.join(' · ');$('notice').textContent=message;return message;
}
function updateBank(){
  $('bank-cash').textContent=fmt(game.balance);$('bank-debt').textContent=fmt(game.debt);
  $('bank-interest').textContent=fmt(game.nextInterestCents()/100);
  $('bank-total-interest').textContent=fmt(game.interestCents/100);
  document.querySelectorAll('[data-borrow]').forEach(button=>button.disabled=!game.canBorrow(Number(button.dataset.borrow)));
  $('repay').disabled=game.debtCents===0||game.cashCents===0;
  $('repay-max').disabled=game.debtCents===0||game.cashCents===0;
  $('repay-amount').max=Math.min(game.balance,game.debt);
  const rows=game.loans.map(loan=>{const row=document.createElement('tr');for(const value of [fmt(loan.principal),`${loan.rate}%`,fmt(loan.balanceCents/100)]){const cell=document.createElement('td');cell.textContent=value;row.append(cell);}return row;});
  $('loan-rows').replaceChildren(...rows);$('no-loans').hidden=game.loans.length>0;$('active-loans').hidden=game.loans.length===0;
}
function update(){
  for(const key of ['balance','packs','spent','earned','debt'])$(key).textContent=fmt(game[key]);
  const net=game.netChange;$('net').textContent=(net>0?'+':'')+fmt(net);$('net').className=net>0?'positive':net<0?'negative':'';
  $('collection-count').textContent=game.owned.length;
  const config=CardGame.pools[selectedPool];const free=game.freeRounds[selectedPool]>0;
  $('sealed').hidden=game.packs>0;$('cards').hidden=game.packs===0;
  $('next').hidden=game.packs===0;$('next').disabled=opening||!game.canOpen(selectedPool);
  $('next').innerHTML=`Open ${config.label.toLowerCase()} pack <span>${free?'FREE':`${config.cost} ◈`}</span>`;
  $('open-pack').disabled=opening||!game.canOpen(selectedPool);
  $('open-pack').setAttribute('aria-label',`Open a ${config.label.toLowerCase()} pack for ${free?'free':`${config.cost} coins`}`);
  $('pack-instruction').textContent=`Click to open · ${free?'FREE':`${config.cost} coins`}`;
  $('sealed').classList.toggle('rare-pool',selectedPool==='rare');
  document.querySelectorAll('[data-pool]').forEach(button=>{const chosen=button.dataset.pool===selectedPool;button.classList.toggle('selected',chosen);button.setAttribute('aria-pressed',String(chosen));});
  $('free-standard').textContent=game.freeRounds.standard;$('free-rare').textContent=game.freeRounds.rare;
  $('pack-index').textContent=game.packs?`${game.cards[0].pool.toUpperCase()} · PACK ${String(game.packs).padStart(2,'0')}`:'5 CARDS';
  $('stage-title').textContent=game.packs?'Your latest pack.':'Pick a pack.';
  const interest=game.nextInterestCents()/100;
  $('instruction').textContent=game.debtCents?`Next pack adds ${fmt(interest)} interest to your debt.`:!game.canOpen(selectedPool)?'Not enough coins. Sell cards, use a free pack, or visit Bank.':'Click to reveal. Click again to sell.';
  $('interest-note').textContent=game.debtCents?`Debt grows on every opened pack, including free packs.`:'Free pack credits are used first.';
  $('sell-all').hidden=game.packs===0;updateSellButton('sell-all',game.cards);updateSellButton('collection-sell-all',game.owned);
  updateCollectionEmpty();updateBank();
}
function buy(event){
  if(opening||event.detail>1||!game.buy(selectedPool))return;
  opening=true;renderCards('cards',game.cards);update();
  const open=game.lastOpen;
  $('notice').textContent=`${CardGame.pools[open.pool].label} pack opened · ${open.free?'Free':`${open.cost} coins`}${open.interest?` · +${fmt(open.interest)} debt interest`:''}`;
  announce($('notice').textContent);$('cards').querySelector('button').focus({preventScroll:true});
  setTimeout(()=>{opening=false;update();},500);
}
function repay(amount){
  const paid=game.repay(amount);update();
  const message=paid?`Repaid ${fmt(paid)} coins. Debt ${fmt(game.debt)}.`:'Enter a positive repayment amount.';
  $('bank-notice').textContent=message;announce(message);
}
for(const button of document.querySelectorAll('[data-pool]'))button.addEventListener('click',()=>{selectedPool=button.dataset.pool;update();});
for(const button of document.querySelectorAll('[data-borrow]'))button.addEventListener('click',event=>{
  if(event.detail>1||!game.borrow(Number(button.dataset.borrow)))return;
  update();const message=`Borrowed ${button.dataset.borrow}. Balance ${fmt(game.balance)}. Debt ${fmt(game.debt)}.`;
  $('bank-notice').textContent=message;announce(message);
});
$('bank').addEventListener('click',()=>{$('bank-notice').textContent='';updateBank();$('bank-dialog').showModal();});
$('close-bank').addEventListener('click',()=>$('bank-dialog').close());
$('repay').addEventListener('click',()=>repay($('repay-amount').valueAsNumber));
$('repay-max').addEventListener('click',()=>repay(Math.min(game.balance,game.debt)));
$('sell-all').addEventListener('click',()=>sellAll('cards'));
$('collection-sell-all').addEventListener('click',()=>sellAll('collection-cards'));
$('open-pack').addEventListener('click',buy); $('next').addEventListener('click',buy);
$('collection').addEventListener('click',()=>{renderCards('collection-cards',game.owned);updateCollectionEmpty();$('collection-dialog').showModal();});
$('reset').addEventListener('click',()=>{document.querySelectorAll('.rare-fx').forEach(el=>el.remove());game=new CardGame();opening=false;selectedPool='standard';$('notice').textContent='';$('bank-notice').textContent='';$('repay-amount').value='';$('cards').replaceChildren();$('collection-cards').replaceChildren();update();announce('Reset. Balance 30 coins.');$('open-pack').focus({preventScroll:true});});
$('debrief').addEventListener('click',()=>$('dialog').showModal());
$('close').addEventListener('click',()=>$('dialog').close());
$('close-collection').addEventListener('click',()=>$('collection-dialog').close());
for(const id of ['dialog','collection-dialog','bank-dialog'])$(id).addEventListener('click',event=>{if(event.target!==$(id))return;const r=$(id).getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)$(id).close();});
const percent = value => new Intl.NumberFormat('en-US',{maximumFractionDigits:3}).format(value*100)+'%';
for(const outcome of CardGame.pools.standard.odds){
  const rare=CardGame.pools.rare.odds.find(r=>r.rarity===outcome.rarity);
  const row=document.createElement('tr');row.className=`odds-${outcome.rarity}`;
  for(const text of [labels[outcome.rarity],percent(outcome.chance),percent(rare.chance),outcome.value===null?'0–1':fmt(outcome.value)]){const cell=document.createElement('td');cell.textContent=text;row.append(cell);}
  $('odds-rows').append(row);
}
for(const [rarity,utility] of Object.entries(CardGame.utilities)){
  const row=document.createElement('tr');for(const text of [`${labels[rarity]} · ${utility.name}`,rewardText({utility})]){const cell=document.createElement('td');cell.textContent=text;row.append(cell);}$('utility-rows').append(row);
}
update();
