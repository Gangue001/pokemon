ONE MORE HAND?

Open index.html in a modern browser. No installation required.
Keep index.html, style.css, engine.js and app.js together.
Internet is needed for Pokemon art; original vector art is the offline fallback.

PLAY
- Start with 30 fictional coins. Standard packs cost 30; Rare packs cost 100.
- Both pools contain five cards. Choose the pool before opening.
- Click to reveal, then click again to sell or claim a utility reward.
- Sell all affects revealed cards only. Collection retains all unsold cards.
- Free pack credits are redeemed before coins and only in the named pool.
- Gold, orange, red/mythic, prismatic and utility reveals have visual effects.
- Reduced-motion preferences are respected.
- Bank offers fictional loans and repayments. Odds & rules explains everything.
- Reset or reload clears all cards, free credits, loans and debt.

ODDS: INDEPENDENTLY PER CARD
Rarity       Standard       Rare        Cash value
Prismatic    0.005%         0.05%       2,000
Mythic/red   0.02%          0.2%        500
Orange       1%             3%          150
Gold         3%             8%          100
Purple       2%             12%         20
Blue         6%             22%         3
Green        10%            25%         2
Common       77.975%        29.75%      0 or 1, equally likely
There are no guaranteed wins, fixed positions or first-pack advantages.
The rarity odds include both cash and utility cards of that rarity.

UTILITY CARDS
10% of each Blue-or-higher rarity becomes a utility instead of a cash card.
Utility cards pay no coins. Sell once to claim:
Blue / Replay: 1 free Standard pack
Purple / Double Replay: 2 free Standard packs
Gold / Rare Pass: 1 free Rare pack
Orange / Twin Rare Pass: 2 free Rare packs
Mythic / Debt Breaker: clear up to 500 existing debt
Prismatic / Grand Pass: 5 free Rare packs
Debt relief has no cash substitute; no debt means no benefit.
Opening a free pack still counts as a round, uses that pool's odds, and adds interest.

LOANS
100 coins: 5% interest per opened pack
300 coins: 8% interest per opened pack
500 coins: 12% interest per opened pack
1,000 coins: 18% interest per opened pack
Loans stack. Each loan keeps its original rate. No origination fees.
Each successful pack opening adds that percentage to each loan's outstanding
balance, including previous interest. Interest is rounded to the nearest 0.01
coin per loan, with half cents rounded up. Free packs also add interest.
Example: borrow 100, then open twice: debt 100 -> 105 -> 110.25.
Changing pools, borrowing, flipping cards, selling and failed purchases do not
add interest. Borrowing is disabled if it would push debt above 5,000.
Interest may take existing debt above that borrowing limit.
Repay any positive amount up to available cash/debt, or choose Pay max.
Repayments and Debt Breaker clear highest-rate loans first.

ACCOUNTING
Cash is spendable coins. Earnings are coin sale proceeds only, never loans.
Spent counts paid pack purchases only; free packs count toward the pack total.
NET = cash - outstanding debt - starting 30 coins.
Interest reduces NET as it accrues. Borrowing and repayment do not change NET.
Debt forgiveness increases NET. Unsold cards and free credits are not valued.
All balances use integer cents internally to avoid cumulative currency errors.

ARTWORK
Pokemon cards show randomly selected species from the original 151, with no
repeated species in the same pack. Species and rarity are independent.
Utility cards use original symbolic artwork instead of Pokemon images.
Names and images: https://pokeapi.co/api/v2/pokemon/{id}/
Metadata is cached in localStorage; the browser caches images normally.
Requests time out after 6.5 seconds. Failed official art tries the normal sprite,
then original vector artwork. Reload resets the game, but not artwork caches.
Pokemon belongs to Nintendo / Creatures / GAME FREAK. Unofficial educational project.

CLASSROOM USE
Fictional odds, fictional debt, no real money, wagering, prizes or redemption.
These are not real Pokemon TCG pull rates or real financial products.
Keyboard: Tab, Enter/Space; Escape closes a dialog.
Validation: node tests/engine.test.cjs
