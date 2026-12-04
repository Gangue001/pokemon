const assert=require('node:assert/strict');
require('../engine.js');
const same=(a,b)=>assert.deepEqual(a,b);
const ledger=g=>{
 assert.equal(g.cashCents,3000+g.earnedCents+g.borrowedCents-g.spentCents-g.repaidCents);
 assert.equal(g.debtCents,g.borrowedCents+g.interestCents-g.repaidCents-g.forgivenCents);
 assert.equal(Math.round(g.netChange*100),g.earnedCents-g.spentCents-g.interestCents+g.forgivenCents);
 assert(Number.isInteger(g.cashCents));assert(Number.isInteger(g.debtCents));
};
// Exhaust the probability grid in both pools; all 8 rarities must match their declared weights.
for(const name of Object.keys(CardGame.pools)){
 const config=CardGame.pools[name];assert.equal(config.odds.reduce((sum,r)=>sum+r.weight,0),100000);
 const counts=Object.fromEntries(config.odds.map(r=>[r.rarity,0]));
 for(let i=0;i<100000;i++)counts[CardGame.rarityFor((i+.5)/100000,name).rarity]++;
 for(const r of config.odds)assert.equal(counts[r.rarity],r.weight);
}
assert.equal(CardGame.pools.standard.cost,30);assert.equal(CardGame.pools.rare.cost,100);
for(const rarity of ['gold','orange','mythic','prismatic'])assert(CardGame.pools.rare.odds.find(r=>r.rarity===rarity).chance>CardGame.pools.standard.odds.find(r=>r.rarity===rarity).chance);
const g=new CardGame(()=>.9);assert.equal(g.balance,30);assert.equal(g.buy('rare'),false);assert(g.buy());
assert(g.cards.every(c=>c.rarity==='common'&&c.value===1));assert.equal(new Set(g.cards.map(c=>c.pokemonId)).size,5);assert.equal(g.buy(),false);
assert.equal(g.sellAll(g.cards.map(c=>c.id)).count,0);
g.cards.forEach((_,i)=>g.interact(i));same(g.sellAll(g.cards.map(c=>c.id)),{count:5,value:5,standardPasses:0,rarePasses:0,debtCleared:0});assert.equal(g.sellAll(g.cards.map(c=>c.id)).count,0);ledger(g);
// Different loan tiers carry their own compounding rates; rejected actions never add interest.
for(const [amount,afterOne,afterTwo] of [[100,105,110.25],[300,324,349.92],[500,560,627.2],[1000,1180,1392.4]]){
 const run=new CardGame(()=>.9);assert(run.borrow(amount));assert.equal(run.debt,amount);run.buy();assert.equal(run.debt,afterOne);run.buy();assert.equal(run.debt,afterTwo);ledger(run);
}
const failed=new CardGame(()=>.9);failed.borrow(100);failed.buy('rare');assert.equal(failed.balance,30);assert.equal(failed.debt,105);assert.equal(failed.buy('rare'),false);assert.equal(failed.debt,105);assert.equal(failed.borrow(200),false);ledger(failed);
const priority=new CardGame(()=>.9);priority.borrow(100);priority.borrow(1000);assert.equal(priority.netChange,0);assert.equal(priority.repay(150),150);assert.equal(priority.loans.find(l=>l.rate===18).balanceCents,85000);assert.equal(priority.loans.find(l=>l.rate===5).balanceCents,10000);assert.equal(priority.repay(NaN),0);assert.equal(priority.repay(-1),0);assert.equal(priority.repay(.01),.01);ledger(priority);
const capped=new CardGame();for(let i=0;i<5;i++)assert(capped.borrow(1000));assert.equal(capped.borrow(100),false);assert.equal(capped.debt,5000);assert.equal(capped.repay(6000),5000);assert.equal(capped.balance,30);assert(capped.borrow(100));ledger(capped);
// Utility rewards happen only on sale, never on reveal; credits stay scoped to their pool.
const passes=new CardGame(()=>.02);passes.buy();assert(passes.cards.every(c=>c.rarity==='gold'&&c.utility));
passes.cards.forEach((_,i)=>passes.interact(i));assert.equal(passes.freeRounds.rare,0);
const rewards=passes.sellAll(passes.cards.map(c=>c.id));assert.equal(rewards.rarePasses,5);assert.equal(rewards.value,0);assert.equal(passes.sellAll(passes.cards.map(c=>c.id)).rarePasses,0);assert.equal(passes.canOpen('standard'),false);assert(passes.canOpen('rare'));
passes.buy('rare');assert.equal(passes.lastOpen.free,true);assert.equal(passes.spent,30);assert.equal(passes.freeRounds.rare,4);assert.equal(passes.balance,0);
passes.borrow(100);const before=passes.balance;passes.buy('rare');assert.equal(passes.balance,before);assert.equal(passes.debt,105);assert.equal(passes.freeRounds.rare,3);ledger(passes);
const double=new CardGame(()=>.05);double.buy();double.cards.forEach((_,i)=>double.interact(i));double.sellAll(double.cards.map(c=>c.id));assert.equal(double.freeRounds.standard,10);assert.equal(double.freeRounds.rare,0);
// Highest cash card remains obtainable and is worth exactly 2,000; loans never inflate earnings.
let index=0;const top=new CardGame(()=>[0,.9,.4][index++%3]);top.buy();assert(top.cards.every(c=>c.rarity==='prismatic'&&!c.utility&&c.value===2000));
top.cards.forEach((_,i)=>top.interact(i));assert.equal(top.sellAll(top.cards.map(c=>c.id)).value,10000);ledger(top);
// Debt relief has no cash substitute and cannot be claimed twice.
index=0;const relief=new CardGame(()=>[.0001,.01,.5][index++%3]);relief.borrow(1000);relief.buy();assert(relief.cards.every(c=>c.utility?.debtRelief===500));
relief.interact(0);assert.equal(relief.debt,1180);relief.interact(0);assert.equal(relief.debt,680);assert.equal(relief.interact(0),false);
relief.cards.forEach((c,i)=>{if(!c.sold)relief.interact(i);});const cleared=relief.sellAll(relief.cards.map(c=>c.id));assert.equal(cleared.debtCleared,680);assert.equal(relief.debt,0);assert.equal(relief.balance,1000);assert.equal(relief.earned,0);ledger(relief);
const fresh=new CardGame();assert.equal(fresh.debt,0);assert.equal(fresh.balance,30);same(fresh.freeRounds,{standard:0,rare:0});
console.log('PASS: both exact probability tables, pool prices, all loan tiers and compound interest, failed/free rounds, highest-rate repayments, credit limit, utility claim-once, pool-specific free packs, 2,000-coin cards, debt relief, reset and cent-accurate accounting.');
