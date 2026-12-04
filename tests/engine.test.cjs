const assert=require('node:assert/strict');
require('../engine.js');
for(const [roll,rarity] of [[0,'orange'],[.009999,'orange'],[.01,'gold'],[.039999,'gold'],[.04,'purple'],[.059999,'purple'],[.06,'blue'],[.199999,'blue'],[.20,'common'],[.999999,'common']])assert.equal(CardGame.rarityFor(roll).rarity,rarity);
assert.equal(CardGame.odds.reduce((sum,r)=>sum+r.chance,0),1);
const common=new CardGame(()=>.9);assert(common.buy());assert(common.cards.every(c=>c.rarity==='common'&&c.value===1));assert.equal(common.balance,0);assert.equal(common.buy(),false);
assert.equal(new Set(common.cards.map(c=>c.pokemonId)).size,5);assert.equal(common.sellAll(common.cards.map(c=>c.id)).count,0);
common.cards.forEach((_,i)=>common.interact(i));assert.equal(common.sellAll(common.cards.map(c=>c.id)).value,5);assert.equal(common.balance,5);
const g=new CardGame(()=>.02);assert(g.buy());assert(g.cards.every(c=>c.rarity==='gold'&&c.value===100));
g.cards.forEach((_,i)=>g.interact(i));assert.deepEqual(g.sellAll(g.cards.map(c=>c.id)),{count:5,value:500});assert.deepEqual(g.sellAll(g.cards.map(c=>c.id)),{count:0,value:0});
g.random=()=>.005;assert(g.buy());assert(g.cards.every(c=>c.rarity==='orange'&&c.value===150));
g.interact(1);g.interact(1);assert.equal(g.interact(1),false);assert.equal(g.balance,30+g.earned-g.spent);assert.equal(g.owned.length,4);
let seed=941;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const counts={orange:0,gold:0,purple:0,blue:0,common:0};let total=0;const n=200000;
for(let i=0;i<n;i++){const r=CardGame.rarityFor(rand());counts[r.rarity]++;total+=r.value===null?(rand()<.5?0:1):r.value;}
for(const r of CardGame.odds)assert(Math.abs(counts[r.rarity]/n-r.chance)<.003);
assert(Math.abs(total/n*5-28.6)<.7);
for(let i=0;i<100;i++){const run=new CardGame(rand);run.buy();assert.equal(new Set(run.cards.map(c=>c.pokemonId)).size,5);assert(run.cards.every(c=>c.pokemonId>=1&&c.pokemonId<=151));}
console.log('PASS: exact probability boundaries, no first-pack guarantee, later gold and orange, preserved accounting/bulk sales, unique species, seeded probability and expected-value checks.');console.log({counts,meanPackValue:total/n*5});
