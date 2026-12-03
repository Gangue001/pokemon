/* Fixed fictional outcomes for classroom use. */
(function (root) {
  const later = [[4,2,1,1,0],[5,3,2,1,1],[5,4,3,2,1],[20,0,0,0,0],[2,2,1,1,0]];
  class Game {
    constructor() { this.balance=30; this.spent=0; this.earned=0; this.packs=0; this.cards=[]; this.inventory=[]; }
    get owned() { return this.inventory.filter(c=>!c.sold); }
    get canBuy() { return this.balance>=30; }
    buy() {
      if(!this.canBuy) return false;
      const values=this.packs===0?[1,2,0,1,100]:later[(this.packs-1)%later.length];
      this.balance-=30; this.spent+=30; this.packs++;
      this.cards=values.map((value,i)=>({id:(this.packs-1)*5+i,pack:this.packs,value,revealed:false,sold:false,rarity:value===100?'gold':value===20?'purple':value>=3?'blue':'common'}));
      this.inventory.push(...this.cards); return true;
    }
    sellAll(ids) {
      const selected=new Set(ids);
      const cards=this.inventory.filter(c=>selected.has(c.id)&&c.revealed&&!c.sold);
      const value=cards.reduce((sum,c)=>sum+c.value,0);
      cards.forEach(c=>{c.sold=true;});
      this.balance+=value;this.earned+=value;
      return {count:cards.length,value};
    }
    interact(i) { return this.interactById(this.cards[i]?.id); }
    interactById(id) {
      const card=this.inventory.find(c=>c.id===id);
      if(!card||card.sold) return false;
      if(!card.revealed){card.revealed=true;return 'revealed';}
      card.sold=true;this.balance+=card.value;this.earned+=card.value;return 'sold';
    }
  }
  root.CardGame=Game;
})(typeof window!=='undefined'?window:globalThis);
