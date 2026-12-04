/* Fictional classroom odds, sampled independently for every card in every pack. */
(function (root) {
  const odds=Object.freeze([
    Object.freeze({rarity:'orange',chance:.01,value:150}),
    Object.freeze({rarity:'gold',chance:.03,value:100}),
    Object.freeze({rarity:'purple',chance:.02,value:20}),
    Object.freeze({rarity:'blue',chance:.14,value:3}),
    Object.freeze({rarity:'common',chance:.80,value:null})
  ]);
  class Game {
    constructor(random=Math.random) { this.random=random;this.balance=30;this.spent=0;this.earned=0;this.packs=0;this.cards=[];this.inventory=[]; }
    static get odds(){return odds;}
    static rarityFor(roll){
      // Explicit boundaries keep the advertised 1%, 3%, 2%, 14%, 80% intervals exact.
      return roll<.01?odds[0]:roll<.04?odds[1]:roll<.06?odds[2]:roll<.20?odds[3]:odds[4];
    }
    get owned(){return this.inventory.filter(c=>!c.sold);}
    get canBuy(){return this.balance>=30;}
    buy(){
      if(!this.canBuy)return false;
      const species=Array.from({length:151},(_,i)=>i+1);
      this.balance-=30;this.spent+=30;this.packs++;
      this.cards=Array.from({length:5},(_,i)=>{
        const outcome=Game.rarityFor(this.random());
        const value=outcome.value===null?(this.random()<.5?0:1):outcome.value;
        const pokemonId=species.splice(Math.floor(this.random()*species.length),1)[0];
        return {id:(this.packs-1)*5+i,pack:this.packs,value,rarity:outcome.rarity,pokemonId,revealed:false,sold:false};
      });
      this.inventory.push(...this.cards);return true;
    }
    sellAll(ids){
      const selected=new Set(ids);
      const cards=this.inventory.filter(c=>selected.has(c.id)&&c.revealed&&!c.sold);
      const value=cards.reduce((sum,c)=>sum+c.value,0);
      cards.forEach(c=>{c.sold=true;});
      this.balance+=value;this.earned+=value;
      return {count:cards.length,value};
    }
    interact(i){return this.interactById(this.cards[i]?.id);}
    interactById(id){
      const card=this.inventory.find(c=>c.id===id);
      if(!card||card.sold)return false;
      if(!card.revealed){card.revealed=true;return 'revealed';}
      card.sold=true;this.balance+=card.value;this.earned+=card.value;return 'sold';
    }
  }
  root.CardGame=Game;
})(typeof window!=='undefined'?window:globalThis);
