/* Fictional, independent per-card odds. Money and loan balances use integer cents. */
(function(root){
  const RARITIES=Object.freeze({
    prismatic:Object.freeze({label:'PRISMATIC',value:2000}),
    mythic:Object.freeze({label:'MYTHIC',value:500}),
    orange:Object.freeze({label:'ULTRA RARE',value:150}),
    gold:Object.freeze({label:'GOLD',value:100}),
    purple:Object.freeze({label:'PURPLE',value:20}),
    blue:Object.freeze({label:'BLUE',value:3}),
    green:Object.freeze({label:'UNCOMMON',value:2}),
    common:Object.freeze({label:'COMMON',value:null})
  });
  const pool=(label,cost,weights)=>Object.freeze({label,cost,odds:Object.freeze(Object.keys(RARITIES).map((rarity,i)=>Object.freeze({rarity,weight:weights[i],chance:weights[i]/100000,value:RARITIES[rarity].value})))});
  const POOLS=Object.freeze({
    standard:pool('Standard',30,[5,20,1000,3000,2000,6000,10000,77975]),
    rare:pool('Rare',100,[50,200,3000,8000,12000,22000,25000,29750])
  });
  const UTILITIES=Object.freeze({
    blue:Object.freeze({name:'Replay',standardPasses:1,rarePasses:0,debtRelief:0}),
    purple:Object.freeze({name:'Double Replay',standardPasses:2,rarePasses:0,debtRelief:0}),
    gold:Object.freeze({name:'Rare Pass',standardPasses:0,rarePasses:1,debtRelief:0}),
    orange:Object.freeze({name:'Twin Rare Pass',standardPasses:0,rarePasses:2,debtRelief:0}),
    mythic:Object.freeze({name:'Debt Breaker',standardPasses:0,rarePasses:0,debtRelief:500}),
    prismatic:Object.freeze({name:'Grand Pass',standardPasses:0,rarePasses:5,debtRelief:0})
  });
  const LOANS=Object.freeze([{amount:100,rate:5},{amount:300,rate:8},{amount:500,rate:12},{amount:1000,rate:18}].map(Object.freeze));
  class Game{
    constructor(random=Math.random){
      this.random=random;this.cashCents=3000;this.spentCents=0;this.earnedCents=0;
      this.packs=0;this.cards=[];this.inventory=[];this.loans=[];this.loanId=0;
      this.borrowedCents=0;this.repaidCents=0;this.interestCents=0;this.forgivenCents=0;
      this.freeRounds={standard:0,rare:0};this.lastOpen=null;
    }
    static get pools(){return POOLS;}
    static get rarities(){return RARITIES;}
    static get utilities(){return UTILITIES;}
    static get loanOptions(){return LOANS;}
    static get creditLimit(){return 5000;}
    static rarityFor(roll,poolName='standard'){
      const config=POOLS[poolName];if(!config)throw new Error('Unknown pool');
      const pick=Math.floor(roll*100000);let end=0;
      for(const outcome of config.odds){end+=outcome.weight;if(pick<end)return outcome;}
      return config.odds[config.odds.length-1];
    }
    get balance(){return this.cashCents/100;}
    get spent(){return this.spentCents/100;}
    get earned(){return this.earnedCents/100;}
    get debtCents(){return this.loans.reduce((sum,l)=>sum+l.balanceCents,0);}
    get debt(){return this.debtCents/100;}
    get netChange(){return (this.cashCents-this.debtCents-3000)/100;}
    get owned(){return this.inventory.filter(c=>!c.sold);}
    get canBuy(){return this.canOpen('standard');}
    canOpen(poolName='standard'){
      const config=POOLS[poolName];return !!config&&(this.freeRounds[poolName]>0||this.cashCents>=config.cost*100);
    }
    canBorrow(amount){return LOANS.some(l=>l.amount===amount)&&this.debtCents+amount*100<=Game.creditLimit*100;}
    borrow(amount){
      const option=LOANS.find(l=>l.amount===amount);if(!option||!this.canBorrow(amount))return false;
      this.loans.push({id:++this.loanId,principal:amount,rate:option.rate,balanceCents:amount*100});
      this.cashCents+=amount*100;this.borrowedCents+=amount*100;return true;
    }
    nextInterestCents(){return this.loans.reduce((sum,l)=>sum+Math.round(l.balanceCents*l.rate/100),0);}
    accrueInterest(){
      let added=0;for(const loan of this.loans){const interest=Math.round(loan.balanceCents*loan.rate/100);loan.balanceCents+=interest;added+=interest;}
      this.interestCents+=added;return added;
    }
    reduceDebt(cents){
      let remaining=Math.min(cents,this.debtCents);const paid=remaining;
      for(const loan of [...this.loans].sort((a,b)=>b.rate-a.rate||a.id-b.id)){
        const amount=Math.min(remaining,loan.balanceCents);loan.balanceCents-=amount;remaining-=amount;if(!remaining)break;
      }
      this.loans=this.loans.filter(l=>l.balanceCents>0);return paid;
    }
    repay(amount){
      if(!Number.isFinite(amount)||amount<=0)return 0;
      const cents=Math.min(Math.round(amount*100),this.cashCents,this.debtCents);if(cents<=0)return 0;
      const paid=this.reduceDebt(cents);this.cashCents-=paid;this.repaidCents+=paid;return paid/100;
    }
    drawCard(poolName,index,species){
      const outcome=Game.rarityFor(this.random(),poolName);
      const utility=UTILITIES[outcome.rarity]&&this.random()<.10?UTILITIES[outcome.rarity]:null;
      const value=utility?0:outcome.value===null?(this.random()<.5?0:1):outcome.value;
      const pokemonId=species.splice(Math.floor(this.random()*species.length),1)[0];
      return {id:(this.packs-1)*5+index,pack:this.packs,pool:poolName,value,rarity:outcome.rarity,utility,pokemonId,revealed:false,sold:false};
    }
    buy(poolName='standard'){
      if(!this.canOpen(poolName))return false;
      const free=this.freeRounds[poolName]>0;const cost=free?0:POOLS[poolName].cost;
      if(free)this.freeRounds[poolName]--;this.cashCents-=cost*100;this.spentCents+=cost*100;
      const interest=this.accrueInterest()/100;this.packs++;
      const species=Array.from({length:151},(_,i)=>i+1);
      this.cards=Array.from({length:5},(_,i)=>this.drawCard(poolName,i,species));
      this.inventory.push(...this.cards);this.lastOpen={pool:poolName,free,cost,interest};return true;
    }
    sellAll(ids){
      const selected=new Set(ids);const cards=this.inventory.filter(c=>selected.has(c.id)&&c.revealed&&!c.sold);
      const result={count:cards.length,value:0,standardPasses:0,rarePasses:0,debtCleared:0};
      for(const card of cards){
        card.sold=true;result.value+=card.value;
        if(card.utility){
          result.standardPasses+=card.utility.standardPasses;result.rarePasses+=card.utility.rarePasses;
          const forgiven=this.reduceDebt(card.utility.debtRelief*100);this.forgivenCents+=forgiven;result.debtCleared+=forgiven/100;
        }
      }
      this.cashCents+=result.value*100;this.earnedCents+=result.value*100;
      this.freeRounds.standard+=result.standardPasses;this.freeRounds.rare+=result.rarePasses;
      return result;
    }
    interact(i){return this.interactById(this.cards[i]?.id);}
    interactById(id){
      const card=this.inventory.find(c=>c.id===id);if(!card||card.sold)return false;
      if(!card.revealed){card.revealed=true;return 'revealed';}
      this.lastSale=this.sellAll([id]);return 'sold';
    }
  }
  root.CardGame=Game;
})(typeof window!=='undefined'?window:globalThis);
