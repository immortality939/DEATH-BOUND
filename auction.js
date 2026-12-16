/* AUCTION HOUSE + ENVELOPE (client). Downloaded from GitHub the first time you tap the Auction House or the envelope icon (same as arena_v2.js).
   AUCTION: every player of the server can post ANY item for chips OR for coins; everybody on that server sees it under the Chips tab / the Coins tab and can buy it. The item leaves your Bag when you post it. You can take it off sale again (it comes back to your envelope).
   ENVELOPE: nothing goes straight into the Bag any more. Bought items (Shop + Auction), the chips of a sale and returned items wait here.
             Tap one -> picture + description + Claim button -> Claim puts it in your Bag (or the chips in your wallet).
   ITEM OFFERS (TradeUI, bottom of this file): Friend List > tap a friend > Send Items. The sender drags items from his Bag into an envelope, puts a price (chips / coins / 0) on each,
   and sends. The friend finds them in his ENVELOPE: tap an offer = it opens + 180 s timer, then Claim (pay) or Cancel. Cancel / time out = the item goes back to the SENDER'S envelope; payment goes to the sender's envelope.
   Server calls (server.js): /api/auction/list|post|buy|cancel   /api/mail/list|claim|shop   /api/trade/send|list|open|claim|cancel     Tables: supabase_auction.sql, supabase_trade.sql
   ctx (from online_v2.js): { h, beep, toast, api(path, body), expired(), parent(), badge(n), player() } */
'use strict';
const AuctionUI = (() => {
  let ctx = null, h = null;
  const fmt = n => (n | 0).toLocaleString();
  const chips = () => { try { return Wallet.get(); } catch (e) { return 0; } };
  const coins = () => { try { return Coins.get(); } catch (e) { return 0; } };
  const spendCur = (cur, n) => cur === 'coins' ? Coins.spend(n) : Wallet.spend(n);
  const haveCur = cur => cur === 'coins' ? coins() : chips();
  const IT = id => { try { return itemById(id) || null; } catch (e) { return null; } };
  const kindOf = it => it.type === 'mat' ? 'mat' : it.potion ? 'potion' : 'gear';
  const GROUPS = [['all', 'All'], ['weapon', 'Weapons'], ['armor', 'Armor'], ['acc', 'Accessories'], ['use', 'Items']];
  const groupOf = it => it.type === 'weapon' ? 'weapon' : ['helmet', 'armor', 'shoes'].includes(it.type) ? 'armor' : (it.type === 'mat' || it.potion) ? 'use' : 'acc';
  const RK = { legendary: 0, epic: 1, rare: 2, common: 3 };
  const chipImg = () => h('img', { class: 'lgchip', src: 'assets/chip.png', alt: '', draggable: 'false' });
  const curImg = cur => cur === 'coins' ? h('i', { class: 'coinglyph' }) : chipImg();
  const isCoinMail = m => m && m.kind === 'chips' && m.item === '__coins';   // a coin sale: the server sends it as a 'chips' mail marked '__coins' (no database change needed)
  const noKeys = el => { el.onkeydown = el.onkeyup = el.onkeypress = e => e.stopPropagation(); return el; };   // the game listens to keys: typing a price must not move the robot

  // ---------- the Bag (what the player owns, and how to add / remove it) ----------
  function bagItems() {
    const D = Profile.data || Profile.load(), out = [];
    for (const id of D.owned) { const it = IT(id); if (!it) continue; if (it.sig && Profile.copies(id) <= 1) continue; out.push({ it, n: 1, kind: 'gear' }); }   // your robot's own signature weapon can never leave
    for (const it of POTION_ITEMS) { const n = Profile.stockOf(it.id); if (n > 0) out.push({ it, n, kind: 'potion' }); }
    for (const it of MAT_ITEMS) { const n = Mats.get(it); if (n > 0) out.push({ it, n, kind: 'mat' }); }
    return out.sort((a, b) => (RK[a.it.rar] ?? 9) - (RK[b.it.rar] ?? 9) || a.it.name.localeCompare(b.it.name));
  }
  function removeFromBag(it, qty) {   // true = removed
    const k = kindOf(it);
    if (k === 'mat') return Mats.spend(it, qty);
    if (k === 'potion') { if (Profile.stockOf(it.id) < qty) return false; Profile.addStock(it.id, -qty); return true; }
    const D = Profile.data || Profile.load(); if (!D.owned.includes(it.id)) return false;
    if (it.sig && Profile.copies(it.id) <= 1) return false;
    { // this copy leaves the Bag (and the robot wearing it), its upgrade level is lost
      D.owned = D.owned.filter(x => x !== it.id); if (D.up) delete D.up[it.id];
      for (const rid in D.eq) for (const key in D.eq[rid]) if (D.eq[rid][key] === it.id) delete D.eq[rid][key];
    }
    Profile.ensureWeapon(); Profile.save(); return true;
  }
  function whyCannotAdd(it, qty) {   // '' = it fits in the Bag
    if (kindOf(it) === 'potion' && Profile.stockOf(it.id) + qty > POTION_MAX) return 'You already carry ' + POTION_MAX + ' ' + it.name + '. Use one first, then claim.';
    return '';
  }
  function addToBag(it, qty, lvl) {   // lvl = the upgrade the item had when it was posted (+8 stays +8)
    const k = kindOf(it);
    if (k === 'mat') Mats.add(it, qty); else if (k === 'potion') Profile.addStock(it.id, qty);
    else {
      const D = Profile.data || Profile.load();
      for (let i = 0; i < qty; i++) { Profile.addCopy(it.id); const nid = D.owned[D.owned.length - 1]; if ((lvl | 0) > 0 && !it.noUp) { D.up = D.up || {}; D.up[nid] = Math.min(UP_MAX, lvl | 0); } }
      Profile.save();
    }
  }

  // ---------- pictures ----------
  function statHtml(it, lvl) {
    try {
      if (it.type === 'necklace') return '<span class="pos">+' + ((it.stats && it.stats.nhp) || 0) + '% of total Health</span>';
      if (it.potion || it.type === 'mat') return '';
      return Profile.statText(statsAt(it, lvl | 0));
    } catch (e) { return ''; }
  }
  function detail(it, qty, kids, lvl) {   // picture + name + rarity + stats + description (the same look as the League Shop); lvl = upgrade level shown as +N
    const st = h('div', { class: 'st' }); st.innerHTML = statHtml(it, lvl);
    return h('div', { class: 'idet', style: '--rc:' + RARITY[it.rar].color },
      it.img ? h('img', { src: it.img, alt: '', draggable: 'false' }) : null,
      h('div', { class: 'in' }, it.name + ((lvl | 0) > 0 ? ' +' + (lvl | 0) : '') + (qty > 1 ? ' ×' + fmt(qty) : '')),
      h('small', null, (it.potion || it.type === 'mat' ? 'Item' : RARITY[it.rar].name + ' ' + it.type)),
      st, h('p', null, it.desc || ''), kids || null);
  }
  function cell(it, qty, bottom, onclick, lvl) {
    return h('div', { class: 'cslot has tap lgn', style: '--rc:' + RARITY[it.rar].color, onclick },
      it.img ? h('img', { src: it.img, alt: '', draggable: 'false' }) : null, h('b', null, it.name), qty > 1 ? h('u', null, '×' + fmt(qty)) : (lvl | 0) > 0 ? h('u', null, '+' + (lvl | 0)) : null, bottom);
  }
  const money = (n, cur) => h('span', { class: 'cost' }, fmt(n) + (cur === 'coins' ? ' coins' : ' chips'));
  const css = `
#onl .au-tabs{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:2px 0}
#onl .au-tabs .wbtn{padding:5px 10px;font-size:13px}#onl .au-tabs .wbtn.on{background:linear-gradient(#5ec7ff,#1f6fa8);border-color:#d7f1ff}
#onl .au-list{height:min(210px,40vh);overflow-y:auto;margin-top:4px}
#onl .au-list .lgshop{padding:2px}
#onl .au-empty{margin:26px 10px;color:#cdb98f;font-size:14px}
#onl .au-bot{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:6px}
#onl .au-in{width:130px;box-sizing:border-box;font:700 18px var(--body,sans-serif);text-align:center;padding:6px;border-radius:9px;border:2px solid #e0a53a;background:#1b0f04;color:#fff2da;user-select:text;-webkit-user-select:text}
#onl .au-step{display:flex;gap:8px;align-items:center;justify-content:center}#onl .au-step b{min-width:56px;color:#ffd34a;font-size:17px}
#onl .au-warn{color:#ffb98a!important;font-weight:700}
#onl .au-mrow{border-bottom:1px solid rgba(255,220,160,.12)}
#onl .au-mrow .wiv{border-bottom:0}#onl .au-mrow .wiv.sel{border-radius:8px 8px 0 0}
#onl .au-mdet{padding:6px 4px 10px;background:rgba(255,211,74,.08);border-radius:0 0 8px 8px}
#onl .au-mdet .note{color:#cdb98f;font:700 12px var(--body,sans-serif)}
#onl .au-new{color:#ff6a5a;font-weight:700}
#onl .au-mlist{width:100%;max-width:none;aspect-ratio:auto;filter:none;height:min(300px,56vh);overflow-y:auto;box-sizing:border-box}
#onl .au-mlist .wiv{font-size:16px;gap:12px;padding:8px 10px}
#onl .au-mlist .wiv img,#onl .au-mlist .wiv .lg{width:40px;height:40px}
#onl .au-mlist .wiv b{min-width:0;line-height:1.25}
#onl .au-mlist .wiv b small{font-size:13px}
#onl .au-mlist .wiv i{flex:none;font-size:17px;white-space:nowrap}
#onl .au-mhint{margin:4px;font-size:14px;color:#e6d3a8}
@media (orientation:landscape) and (max-height:520px){#onl .au-mlist{height:calc(100vh - 118px)}#onl .au-mhint{font-size:13px;margin:2px}}
#onl .au-c{max-height:94vh;overflow-y:auto;box-sizing:border-box}
#onl .au-c .idet{gap:3px}
#onl .au-c .idet img{width:52px;height:52px;padding:3px}
#onl .au-c .idet img.lgchip{width:18px;height:18px;padding:0;border:0;background:none;border-radius:0}
#onl .au-c .idet .in{font-size:16px}
#onl .au-c .idet .st{flex-direction:row;flex-wrap:wrap;justify-content:center;gap:0 10px;font-size:11px}
#onl .au-c .idet p{font-size:11px}
#onl .au-acts{position:sticky;bottom:-6px;z-index:2;display:flex;gap:8px;justify-content:center;padding:6px 0 2px;background:linear-gradient(rgba(122,74,31,0),#7a4a1f 35%)}
#onl .tr-wrap{display:flex;gap:8px;flex-wrap:wrap;align-items:stretch;margin-top:4px}
#onl .tr-bag{flex:1 1 240px;min-width:0}
#onl .tr-bag .au-list{height:min(230px,44vh)}
#onl .tr-bag .cslot{touch-action:pan-y;user-select:none;-webkit-user-select:none}
#onl .tr-env{flex:1 1 250px;min-width:0;border:2px dashed #e0a53a;border-radius:12px;background:rgba(255,211,74,.07);padding:6px;display:flex;flex-direction:column;gap:4px;box-sizing:border-box}
#onl .tr-env.hot{background:rgba(255,211,74,.28);border-style:solid}
#onl .tr-env h4{margin:0;font:400 15px var(--disp,sans-serif);color:#ffd34a;text-align:center}
#onl .tr-lines{height:min(190px,36vh);overflow-y:auto}
#onl .tr-empty{margin:34px 8px;color:#cdb98f;font-size:13px;text-align:center}
#onl .tr-line{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:5px 3px;border-bottom:1px solid rgba(255,220,160,.15)}
#onl .tr-line img.ic{width:36px;height:36px;object-fit:contain;flex:none}
#onl .tr-line b{flex:1 1 80px;min-width:0;font-size:13px;text-align:left;line-height:1.2}
#onl .tr-line b small{display:block;color:#cdb98f;font-size:11px}
#onl .tr-pr{display:flex;gap:5px;align-items:center;flex:1 1 100%;justify-content:flex-end}
#onl .tr-cur{display:flex;gap:4px}
#onl .tr-cur .wbtn{padding:3px 7px;font-size:12px;display:flex;align-items:center;gap:3px}
#onl .tr-cur .wbtn.on{background:linear-gradient(#5ec7ff,#1f6fa8);border-color:#d7f1ff}
#onl .tr-in{width:84px;box-sizing:border-box;font:700 15px var(--body,sans-serif);text-align:center;padding:4px;border-radius:8px;border:2px solid #e0a53a;background:#1b0f04;color:#fff2da;user-select:text;-webkit-user-select:text}
#onl .tr-x{flex:none;padding:2px 8px;font-size:13px}
#onl .tr-q{display:flex;gap:4px;align-items:center}#onl .tr-q .wbtn{padding:1px 8px;font-size:13px}#onl .tr-q b{flex:none;min-width:34px;text-align:center;font-size:13px;color:#ffd34a}
#onl .tr-ghost{position:fixed;z-index:300;pointer-events:none;width:70px;opacity:.92;transform:translate(-50%,-60%) scale(1.08);filter:drop-shadow(0 6px 8px rgba(0,0,0,.6))}
#onl .au-cd{color:#ffd34a;font-size:17px}#onl .au-cd.au-warn{color:#ff8a6a!important}
#onl .au-offh{margin:6px 4px 2px;font:400 14px var(--disp,sans-serif);color:#ffd34a;text-align:left}
`;
  function ensureCss() { if (!document.getElementById('auCss')) document.head.append(h('style', { id: 'auCss' }, css)); }
  const wood = (ctxEl, inner, w) => { const p = h('div', { class: 'pop wood', style: 'z-index:60', onclick: e => { if (e.target === p) p.remove(); } }, h('div', { class: 'wpnl lgw au-c', style: 'width:min(' + (w || 420) + 'px,96vw)' }, inner)); ctxEl.append(p); return p; };
  const fail = e => { if (e && e.status === 401) { ctx.expired(); return; } ctx.toast((e && e.message) || 'Something went wrong.'); };

  // =============================== AUCTION HOUSE ===============================
  function open(c) {
    ctx = c; h = c.h; ensureCss();
    const t = ctx.parent(); if (!t) return;
    let data = null, err = '', busy = false, tab = 'chips', view = 'buy', grp = 'all', box = null, tm = null, mailN = 0;
    const list = h('div', { class: 'au-list' }), stats = h('div', { class: 'lgstats' }), tabs = h('div', { class: 'au-tabs' }), sub = h('div', { class: 'au-tabs' }), bot = h('div', { class: 'au-bot' });
    const close = () => { clearInterval(tm); if (box) box.remove(); };
    const load = async () => {
      try { data = await ctx.api('auction/list'); err = ''; } catch (e) { if (e.status === 401) return ctx.expired(); err = e.message || 'Could not load the Auction House.'; }
      try { const m = await ctx.api('mail/list'); mailN = (m.mail || []).length; ctx.badge(mailN); } catch (e) { }
      if (box && box.isConnected) draw();
    };
    const mine = () => ((data && data.listings) || []).filter(l => l.mine);
    function draw() {
      const sc = list.scrollTop;
      stats.replaceChildren(h('div', { class: 'lgs gold' }, h('span', null, tab === 'coins' ? 'My Coins' : 'My Chips'), h('b', null, fmt(haveCur(tab)))), h('div', { class: 'lgs' }, h('span', null, 'On sale'), h('b', null, mine().length + '/' + ((data && data.max) || 30))));
      tabs.replaceChildren(h('div', { class: 'wbtn' + (tab === 'chips' ? ' on' : ''), onclick: () => { ctx.beep(); tab = 'chips'; draw(); } }, 'Chips'),
        h('div', { class: 'wbtn' + (tab === 'coins' ? ' on' : ''), onclick: () => { ctx.beep(); tab = 'coins'; draw(); } }, 'Coins'));
      sub.replaceChildren(h('div', { class: 'wbtn' + (view === 'buy' ? ' on' : ''), onclick: () => { ctx.beep(); view = 'buy'; draw(); } }, 'Buy'),
        h('div', { class: 'wbtn' + (view === 'mine' ? ' on' : ''), onclick: () => { ctx.beep(); view = 'mine'; draw(); } }, 'My Items'),
        ...(view === 'buy' ? GROUPS.map(([g, n]) => h('div', { class: 'wbtn' + (grp === g ? ' on' : ''), style: 'padding:5px 7px;font-size:12px', onclick: () => { ctx.beep(); grp = g; draw(); } }, n)) : []));
      let rows = ((data && data.listings) || []).filter(l => (l.cur || 'chips') === tab);
      rows = view === 'mine' ? rows.filter(l => l.mine) : rows.filter(l => (grp === 'all' || (IT(l.item) && groupOf(IT(l.item)) === grp)));
      const cells = rows.map(l => { const it = IT(l.item); if (!it) return null; return cell(it, l.qty, money(l.price, l.cur), () => { ctx.beep(); listingPop(l, it); }, l.lvl); }).filter(Boolean);
      list.replaceChildren(err ? h('p', { class: 'au-empty' }, err) : !data ? h('p', { class: 'au-empty' }, 'Loading...') :
        cells.length ? h('div', { class: 'lgshop' }, cells) : h('p', { class: 'au-empty' }, view === 'mine' ? 'You have nothing on sale for ' + tab + '. Tap "Post Item".' : 'Nothing is for sale for ' + tab + ' yet. Be the first: post an item!'));
      list.scrollTop = sc;
      bot.replaceChildren(h('div', { class: 'wbtn', onclick: () => { ctx.beep(); postPop(); } }, 'Post Item'),
        h('div', { class: 'wbtn', onclick: () => { ctx.beep(); MailUI.open(ctx); } }, mailN ? 'Envelope (' + mailN + ')' : 'Envelope'),
        h('div', { class: 'wbtn', onclick: () => { ctx.beep(); load(); } }, 'Refresh'));
    }
    // --- a listing: picture, description, price, Buy (or Cancel when it is yours) ---
    function listingPop(l, it) {
      let p = null;
      const buyBtn = l.mine ? h('div', { class: 'wbtn red', onclick: async () => {
        ctx.beep(); if (busy) return; busy = true;
        try { await ctx.api('auction/cancel', { id: l.id }); ctx.toast('Taken off sale. It is waiting in your envelope.'); p.remove(); } catch (e) { fail(e); }
        busy = false; load();
      } }, 'Cancel sale') : haveCur(l.cur) < l.price ? h('div', { class: 'wbtn off' }, 'Need ' + fmt(l.price - haveCur(l.cur)) + ' more ' + (l.cur === 'coins' ? 'coins' : 'chips')) : h('div', { class: 'wbtn', onclick: async () => {
        ctx.beep(); if (busy) return; if (haveCur(l.cur) < l.price) return ctx.toast('Not enough ' + (l.cur === 'coins' ? 'coins' : 'chips') + '.'); busy = true;
        try { await ctx.api('auction/buy', { id: l.id }); spendCur(l.cur, l.price); try { if (l.cur !== 'coins') ctx.quest && ctx.quest('auction_spend', { amount: l.price }); } catch (e) { } ctx.toast(it.name + ' bought! Open the envelope to claim it.'); p.remove(); } catch (e) { fail(e); }
        busy = false; load();
      } }, 'Buy for ' + fmt(l.price));
      p = wood(t, detail(it, l.qty, [
        h('p', null, 'Seller: ' + (l.mine ? 'you' : l.seller)),
        h('div', { class: 'lgc' }, 'Price: ', curImg(l.cur), h('b', null, fmt(l.price) + (l.cur === 'coins' ? ' coins' : ' chips')), '  (you have ' + fmt(haveCur(l.cur)) + ')'),
        h('div', { class: 'au-acts' }, buyBtn, h('div', { class: 'wbtn', onclick: () => { ctx.beep(); p.remove(); } }, 'Close'))], l.lvl), 400);
    }
    // --- post: pick an item from the Bag, set the quantity (stacks) and the price ---
    function postPop() {
      const bag = bagItems(); let p = null, pick = null, qty = 1, price = '';
      const body = h('div', { class: 'idet' });
      p = wood(t, body, 440);
      const render = () => {
        if (!pick) {
          return body.replaceChildren(h('div', { class: 'in' }, 'Post an item'), h('small', null, 'Tap an item from your Bag'),
            bag.length ? h('div', { class: 'au-list', style: 'width:100%;height:min(220px,42vh)' }, h('div', { class: 'lgshop' }, bag.map(o => cell(o.it, o.n, null, () => { ctx.beep(); pick = o; qty = 1; price = String(itemPrice(o.it) || 100); render(); }, o.kind === 'gear' ? Profile.lvl(o.it.id) : 0)))) : h('p', { class: 'au-empty' }, 'Your Bag is empty.'),
            h('p', null, 'Only your robot\'s own signature weapon cannot be sold.'), h('div', { class: 'wbtn', onclick: () => { ctx.beep(); p.remove(); } }, 'Close'));
        }
        const it = pick.it, k = pick.kind, upLv = k === 'gear' ? Profile.lvl(it.id) : 0, wornLast = k === 'gear' && pick.n <= 1;
        const inp = noKeys(h('input', { class: 'au-in', type: 'text', inputmode: 'numeric', maxlength: '7', value: price, placeholder: tab === 'coins' ? 'coins' : 'chips' }));
        inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 7); price = inp.value; };
        const step = k === 'mat' ? h('div', { class: 'au-step' }, h('div', { class: 'wbtn', onclick: () => { ctx.beep(); qty = Math.max(1, qty - 1); render(); } }, '-'), h('b', null, '×' + fmt(qty)),
          h('div', { class: 'wbtn', onclick: () => { ctx.beep(); qty = Math.min(pick.n, qty + 1); render(); } }, '+'), h('div', { class: 'wbtn', onclick: () => { ctx.beep(); qty = pick.n; render(); } }, 'All')) : null;
        body.style.cssText = '--rc:' + RARITY[it.rar].color;
        body.replaceChildren(...detail(it, k === 'mat' ? qty : 1, [
          step, h('div', { class: 'lgc' }, 'You own ×' + fmt(pick.n) + (itemPrice(it) && tab !== 'coins' ? '  ·  Shop price ' + fmt(itemPrice(it)) : '')),
          h('div', { class: 'lgc' }, (k === 'mat' && qty > 1 ? 'Price for all ×' + fmt(qty) + ':' : 'Price') + (tab === 'coins' ? ' (coins):' : (k === 'mat' && qty > 1 ? '' : ':')), curImg(tab), inp),
          upLv > 0 ? h('p', { class: 'au-warn' }, 'Its upgrade +' + upLv + ' goes with it: the buyer gets it as +' + upLv + '.') : null,
          wornLast ? h('p', null, 'It is your last copy: robots wearing it will take it off.') : null,
          h('div', { class: 'au-acts' }, h('div', { class: 'wbtn', onclick: async () => {
            ctx.beep(); if (busy) return; const pr = price | 0; if (pr < 1) return ctx.toast('Type a price in ' + tab + '.');
            const n = k === 'mat' ? qty : 1; if (!removable(it, n)) return ctx.toast('You do not have it any more.');
            const lv = k === 'gear' ? Profile.lvl(it.id) : 0;   // read the upgrade BEFORE the item leaves the Bag
            busy = true;
            try { await ctx.api('auction/post', { item: baseId(it.id), qty: n, price: pr, cur: tab, lvl: lv }); removeFromBag(it, n); try { ctx.quest && ctx.quest('auction_post'); } catch (e) { } ctx.toast(it.name + ' is on sale for ' + fmt(pr) + ' ' + tab + '.'); p.remove(); view = 'mine'; }
            catch (e) { fail(e); }
            busy = false; load();
          } }, 'Post for sale'), h('div', { class: 'wbtn red', onclick: () => { ctx.beep(); pick = null; render(); } }, 'Back'))], upLv).childNodes);
      };
      render();
    }
    const removable = (it, n) => { const k = kindOf(it); if (k === 'mat') return Mats.get(it) >= n; if (k === 'potion') return Profile.stockOf(it.id) >= n; return Profile.copies(it.id) > (it.sig ? 1 : 0); };

    const title = h('div', { class: 'lgtitle' }, h('span', null, 'Auction House'), h('div', { class: 'lgx wbtn', onclick: () => { ctx.beep(); close(); } }, 'X'));
    box = h('div', { class: 'pop wood', onclick: e => { if (e.target === box) close(); } }, h('div', { class: 'wpnl lgw au-c', style: 'width:min(560px,98vw)' }, title, stats, tabs, sub, list, bot));
    t.append(box); draw(); load();
    tm = setInterval(() => { if (!box || !box.isConnected) return clearInterval(tm); const a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return; if (!busy) load(); }, 6000);
  }
  return { open, init(c) { ctx = c; h = c.h; }, helpers: { IT, kindOf, whyCannotAdd, addToBag, detail, fmt, noKeys, wood, fail, chipImg, ensureCss, isCoinMail, bagItems, removeFromBag, cell, curImg, haveCur, spendCur, groupOf } };
})();

// =============================== ENVELOPE (mail) ===============================
const MailUI = (() => {
  function open(ctx) {
    AuctionUI.init(ctx); const h = ctx.h, H = AuctionUI.helpers, t = ctx.parent(); if (!t) return; H.ensureCss();
    let mail = null, err = '', sel = null, busy = false, box = null, tm = null;
    let offers = [], osel = null, tk = null; const dl = {}, lapsed = new Set();   // item offers from friends: dl[id] = the moment (phone clock) the 180 s are over
    const close = () => { clearInterval(tm); clearInterval(tk); if (box) box.remove(); };
    const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    const live = () => offers.filter(o => !(o.opened && dl[o.id] != null && dl[o.id] <= Date.now()));   // an offer whose time is over is already on its way back to the sender
    const list = h('div', { class: 'wlst au-mlist' });   // NOT 'big': the generic .big picture rule squeezed this list into a narrow strip
    const load = async () => {
      try { const j = await ctx.api('mail/list'); mail = j.mail || []; err = ''; } catch (e) { if (e.status === 401) return ctx.expired(); err = e.message || 'Could not open the envelope.'; }
      try { const j = await ctx.api('trade/list'); offers = j.offers || []; const now = Date.now(); for (const o of offers) { if (o.left != null) dl[o.id] = now + o.left * 1000; else delete dl[o.id]; } } catch (e) { if (e.status === 401) return ctx.expired(); offers = []; }   // an old server without /api/trade: no offers, the envelope still works
      if (mail) ctx.badge(mail.length + live().length);
      if (sel && mail && !mail.some(m => m.id === sel)) sel = null;
      if (osel && !offers.some(o => o.id === osel)) osel = null;
      if (box && box.isConnected) draw();
    };
    async function claim(m) {
      if (busy) return; const it = m.item ? H.IT(m.item) : null;
      if (m.kind === 'item') { if (!it) return ctx.toast('Unknown item. Update the game first.'); const why = H.whyCannotAdd(it, m.qty); if (why) return ctx.toast(why); }
      busy = true;
      try {
        const j = await ctx.api('mail/claim', { id: m.id }), mm = j.mail;   // the server deleted the envelope first: it can never be claimed twice
        if (mm.kind === 'item') { H.addToBag(it, mm.qty, mm.lvl); ctx.toast(it.name + (mm.lvl > 0 ? ' +' + mm.lvl : '') + (mm.qty > 1 ? ' ×' + H.fmt(mm.qty) : '') + ' is in your Bag!'); }
        else if (H.isCoinMail(mm)) { Coins.add(mm.chips); ctx.toast('+' + H.fmt(mm.chips) + ' coins!'); }
        else { Wallet.add(mm.chips); ctx.toast('+' + H.fmt(mm.chips) + ' chips!'); }
        sel = null;
      } catch (e) { H.fail(e); }
      busy = false; load();
    }
    // Claim All: claims every envelope in a row (items that do not fit in the Bag are skipped and stay in the envelope)
    async function claimAll() {
      if (busy || !mail || !mail.length) return; busy = true; let n = 0, chips = 0, coinsN = 0, skipped = 0, why = '', failed = ''; const take = [], pend = {};
      for (const m of mail.slice()) {   // decide first what fits in the Bag (potions have a limit), then claim EVERYTHING in ONE request (fast)
        const it = m.item ? H.IT(m.item) : null;
        if (m.kind === 'item') { const w = it ? H.whyCannotAdd(it, m.qty + (pend[it.id] || 0)) : 'Unknown item. Update the game first.'; if (w) { skipped++; why = why || w; continue; } if (it) pend[it.id] = (pend[it.id] || 0) + m.qty; }
        take.push(m);
      }
      if (take.length) {
        try {
          const j = await ctx.api('mail/claim_all', { ids: take.map(m => m.id) });
          for (const mm of (j.mails || [])) {
            const it = mm.item ? H.IT(mm.item) : null;
            if (mm.kind === 'item') { if (!it) continue; H.addToBag(it, mm.qty, mm.lvl); } else if (H.isCoinMail(mm)) { Coins.add(mm.chips); coinsN += mm.chips; } else { Wallet.add(mm.chips); chips += mm.chips; }
            n++;
          }
        } catch (e) { if (e && e.status === 401) { busy = false; return ctx.expired(); } failed = (e && e.message) || 'Could not claim.'; }
      }
      sel = null; busy = false;
      if (failed) ctx.toast(failed);
      else if (!n && skipped) ctx.toast(why);
      else ctx.toast('Claimed ' + n + (n === 1 ? ' envelope' : ' envelopes') + ((chips || coinsN) ? ' (' + [chips ? '+' + H.fmt(chips) + ' chips' : '', coinsN ? '+' + H.fmt(coinsN) + ' coins' : ''].filter(Boolean).join(', ') + ')' : '') + '!' + (skipped ? ' ' + skipped + ' did not fit in your Bag: make space, then press Claim All again.' : ''));
      load();
    }
    // ---- item offers from friends: tap = open (180 s start), then Claim (pay) or Cancel (back to the sender) ----
    async function openOffer(o) {
      if (busy) return; if (osel === o.id) { osel = null; return draw(); }
      if (o.opened) { osel = o.id; return draw(); }
      busy = true;
      try { const j = await ctx.api('trade/open', { id: o.id }); Object.assign(o, j.offer); if (o.left != null) dl[o.id] = Date.now() + o.left * 1000; osel = o.id; }
      catch (e) { H.fail(e); }
      busy = false; load();
    }
    async function claimOffer(o) {
      if (busy) return; const it = H.IT(o.item); if (!it) return ctx.toast('Unknown item. Update the game first.');
      const why = H.whyCannotAdd(it, o.qty); if (why) return ctx.toast(why);
      if (dl[o.id] != null && dl[o.id] <= Date.now()) { ctx.toast('The time ran out. It went back to the sender.'); return load(); }
      if (o.price > 0 && H.haveCur(o.cur) < o.price) return ctx.toast('You need ' + H.fmt(o.price - H.haveCur(o.cur)) + ' more ' + o.cur + '.');
      busy = true;
      try {
        await ctx.api('trade/claim', { id: o.id });   // the server removed the offer and sent the payment to the sender's envelope: now the phone takes the payment
        if (o.price > 0) H.spendCur(o.cur, o.price);
        H.addToBag(it, o.qty, o.lvl); osel = null;
        ctx.toast(it.name + (o.lvl > 0 ? ' +' + o.lvl : '') + ' is in your Bag!' + (o.price > 0 ? ' Paid ' + H.fmt(o.price) + ' ' + o.cur + '.' : ''));
        try { ctx.nudge && ctx.nudge(); } catch (e) { }
      } catch (e) { H.fail(e); }
      busy = false; load();
    }
    async function cancelOffer(o) {
      if (busy) return; busy = true;
      try { await ctx.api('trade/cancel', { id: o.id }); osel = null; ctx.toast('Sent back to ' + o.from + '.'); } catch (e) { H.fail(e); }
      busy = false; load();
    }
    function offerRow(o) {
      const it = H.IT(o.item), open_ = osel === o.id && o.opened, free = !(o.price > 0);
      const pic = it && it.img ? h('img', { src: it.img, alt: '' }) : h('div', { class: 'lg' }, '?');
      const nm = it ? it.name + (o.lvl > 0 ? ' +' + o.lvl : '') + (o.qty > 1 ? ' \u00d7' + H.fmt(o.qty) : '') : 'Unknown item';
      const r = h('div', { class: 'wiv' + (open_ ? ' sel' : ''), onclick: () => { ctx.beep(); openOffer(o); } }, pic,
        h('b', null, 'From ' + o.from, h('small', null, nm + (o.opened ? '' : ' \u00b7 tap to open (180 s to claim)'))),
        h('i', null, free ? 'Free' : [H.curImg(o.cur), ' ' + H.fmt(o.price)]));
      if (!open_) return h('div', { class: 'au-mrow' }, r);
      const have = H.haveCur(o.cur), left = Math.max(0, Math.ceil(((dl[o.id] || 0) - Date.now()) / 1000));
      const claimBtn = !free && have < o.price ? h('div', { class: 'wbtn off' }, 'Need ' + H.fmt(o.price - have) + ' more ' + o.cur) : h('div', { class: 'wbtn', onclick: () => { ctx.beep(); claimOffer(o); } }, free ? 'Claim' : 'Pay ' + H.fmt(o.price) + ' & Claim');
      const kids = [h('p', { class: 'note' }, o.from + ' sent you this.'),
        h('div', { class: 'lgc' }, 'Price: ', free ? h('b', null, 'Free gift') : [H.curImg(o.cur), h('b', null, H.fmt(o.price) + (o.cur === 'coins' ? ' coins' : ' chips')), '  (you have ' + H.fmt(have) + ')']),
        h('div', { class: 'lgc' }, 'Time left: ', h('b', { class: 'au-cd' + (left <= 30 ? ' au-warn' : ''), 'data-cd': o.id }, mmss(left))),
        h('div', { class: 'au-acts' }, claimBtn, h('div', { class: 'wbtn red', onclick: () => { ctx.beep(); cancelOffer(o); } }, 'Cancel'))];
      const det = it ? H.detail(it, o.qty, kids, o.lvl) : h('div', { class: 'idet' }, h('p', null, 'This item is not in this version of the game yet.'), kids[kids.length - 1]);
      return h('div', { class: 'au-mrow' }, r, h('div', { class: 'au-mdet' }, det));
    }
    const tick = () => {   // the countdown of the open offer; when the time is over the item is already on its way back to the sender
      const now = Date.now(); let over = false;
      for (const o of offers) {
        if (!o.opened || dl[o.id] == null) continue;
        const s = Math.max(0, Math.ceil((dl[o.id] - now) / 1000)), el = list.querySelector('[data-cd="' + o.id + '"]');
        if (el) { el.textContent = mmss(s); el.classList.toggle('au-warn', s <= 30); }
        if (s <= 0 && !lapsed.has(o.id)) { lapsed.add(o.id); over = true; }
      }
      if (over) { ctx.toast('Time ran out. The item went back to the sender.'); osel = null; draw(); setTimeout(() => { if (box && box.isConnected) load(); }, 1500); }
    };
    const allBtn = h('div', { class: 'wbtn', style: 'min-width:200px;text-align:center', onclick: () => { ctx.beep(); claimAll(); } }, 'Claim All');
    const allRow = h('div', { style: 'display:flex;justify-content:center;margin:2px 0 5px' }, allBtn);
    function row(m) {
      const it = m.item ? H.IT(m.item) : null, open_ = sel === m.id;
      const cm = H.isCoinMail(m), pic = cm ? h('div', { class: 'lg' }, h('i', { class: 'coinglyph' })) : m.kind === 'chips' ? h('img', { src: 'assets/chip.png', alt: '' }) : it && it.img ? h('img', { src: it.img, alt: '' }) : h('div', { class: 'lg' }, '?');
      const r = h('div', { class: 'wiv' + (open_ ? ' sel' : ''), onclick: () => { ctx.beep(); sel = open_ ? null : m.id; draw(); } }, pic,
        h('b', null, m.title, h('small', null, (it ? it.name + (m.lvl > 0 ? ' +' + m.lvl : '') + (m.qty > 1 ? ' ×' + H.fmt(m.qty) : '') : cm ? 'Coins' : m.kind === 'chips' ? 'Chips' : 'Unknown item') + (m.note ? ' · ' + m.note : ''))),
        h('i', null, m.kind === 'chips' ? '+' + H.fmt(m.chips) : '×' + H.fmt(m.qty)));
      if (!open_) return h('div', { class: 'au-mrow' }, r);
      const claimBtn = h('div', { class: 'wbtn', onclick: () => { ctx.beep(); claim(m); } }, m.kind === 'chips' ? 'Claim ' + H.fmt(m.chips) + (cm ? ' coins' : ' chips') : 'Claim');
      const det = m.kind === 'chips'
        ? h('div', { class: 'idet' }, (cm ? h('i', { class: 'coinglyph', style: 'width:40px;height:40px' }) : h('img', { src: 'assets/chip.png', alt: '', draggable: 'false' })), h('div', { class: 'in' }, H.fmt(m.chips) + (cm ? ' coins' : ' chips')), h('p', null, (m.title && /^Quest/.test(m.title) ? '' : (it ? it.name + (m.qty > 1 ? ' ×' + H.fmt(m.qty) : '') : 'Your item') + ' was sold. ') + (m.note || '')), h('div', { class: 'au-acts' }, claimBtn))
        : it ? H.detail(it, m.qty, [h('p', { class: 'note' }, m.note || ''), h('div', { class: 'au-acts' }, claimBtn)], m.lvl) : h('div', { class: 'idet' }, h('p', null, 'This item is not in this version of the game yet.'));
      return h('div', { class: 'au-mrow' }, r, h('div', { class: 'au-mdet' }, det));
    }
    function draw() {
      const sc = list.scrollTop; allRow.style.display = mail && mail.length > 1 ? 'flex' : 'none'; allBtn.textContent = 'Claim All' + (mail ? ' (' + mail.length + ')' : '');
      const offs = live();
      list.replaceChildren(...(err ? [h('p', null, err)] : !mail ? [h('p', null, 'Loading...')] : [
        ...(offs.length ? [h('div', { class: 'au-offh' }, 'Item offers from friends (' + offs.length + ')'), ...offs.map(offerRow), ...(mail.length ? [h('div', { class: 'au-offh' }, 'Mail')] : [])] : []),
        ...(mail.length ? mail.map(row) : offs.length ? [] : [h('p', null, 'Your envelope is empty. Bought items wait here.')])]));
      list.scrollTop = sc;
    }
    const title = h('div', { class: 'lgtitle' }, h('span', null, 'Envelope'), h('div', { class: 'lgx wbtn', onclick: () => { ctx.beep(); close(); } }, 'X'));
    box = h('div', { class: 'pop wood', style: 'z-index:65', onclick: e => { if (e.target === box) close(); } }, h('div', { class: 'wpnl lgw au-c', style: 'width:min(640px,96vw)' }, title,
      h('p', { class: 'au-mhint' }, 'Bought items, sale money, returned items and item offers from friends. Tap one, then Claim, or press Claim All.'), allRow, list));
    t.append(box); draw(); load();
    tm = setInterval(() => { if (!box || !box.isConnected) return clearInterval(tm); if (!busy) load(); }, 8000);
    tk = setInterval(() => { if (!box || !box.isConnected) return clearInterval(tk); tick(); }, 1000);
  }
  return { open };
})();

// =============================== SEND ITEMS TO A FRIEND (Friend List > tap a friend > Send Items) ===============================
// The sender drags items from his Bag into the envelope (tap also works), sets a price on each one (chips / coins / 0 = free gift) and sends.
// Each item becomes its own offer in the friend's envelope. The items leave the Bag when you send; they come back to YOUR envelope if he cancels or the 180 s run out.
const TradeUI = (() => {
  function open(ctx, to) {
    AuctionUI.init(ctx); const h = ctx.h, H = AuctionUI.helpers, t = ctx.parent(); if (!t || !to) return; H.ensureCss();
    const MAXL = 12; let noClick = false, box = null, busy = false, att = [], ghost = null, drag = null;   // att = [{ it, kind, n, qty, lvl, price, cur }]
    const attached = it => att.some(a => a.it.id === it.id);
    const removable = (it, n) => { const k = H.kindOf(it); if (k === 'mat') return Mats.get(it) >= n; if (k === 'potion') return Profile.stockOf(it.id) >= n; return Profile.copies(it.id) > (it.sig ? 1 : 0); };
    const close = () => { stopDrag(); if (box) box.remove(); };
    function attach(o) {
      if (attached(o.it)) return ctx.toast(o.it.name + ' is already in the envelope.');
      if (att.length >= MAXL) return ctx.toast('An envelope holds up to ' + MAXL + ' items. Send this one first.');
      att.push({ it: o.it, kind: o.kind, n: o.n, qty: 1, lvl: o.kind === 'gear' ? Profile.lvl(o.it.id) : 0, price: '0', cur: 'chips' }); draw();
    }
    // ---- drag (finger or mouse): hold a moment on a touch screen so the list can still be scrolled ----
    function startDrag(ev, o, el) {
      if (ev.button > 0) return; const sx = ev.clientX, sy = ev.clientY, touch = ev.pointerType === 'touch'; let on = false, timer = null;
      let lastX = sx, lastY = sy; const track = e => { lastX = e.clientX; lastY = e.clientY; };
      const begin = () => { on = true; drag = { o }; ghost = el.cloneNode(true); ghost.className += ' tr-ghost'; ghost.removeAttribute('id'); document.body.append(ghost); move(sx, sy); try { navigator.vibrate && navigator.vibrate(15); } catch (e) { } };
      const move = (x, y) => { if (!ghost) return; ghost.style.left = x + 'px'; ghost.style.top = y + 'px'; const z = zone(); if (z) { const r = z.getBoundingClientRect(); z.classList.toggle('hot', x >= r.left && x <= r.right && y >= r.top && y <= r.bottom); } };
      const onMove = e => { if (e.pointerId !== ev.pointerId) return; track(e); if (!on) { if (Math.hypot(e.clientX - sx, e.clientY - sy) > (touch ? 12 : 6)) { if (touch) end(false); else begin(); } } if (on) move(e.clientX, e.clientY); };
      const noScroll = e => { if (on) e.preventDefault(); };
      const end = drop => {
        clearTimeout(timer); document.removeEventListener('pointermove', onMove); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', cancel); document.removeEventListener('touchmove', noScroll);
        if (on) { const z = zone(); let inside = false; if (z && drop) { const r = z.getBoundingClientRect(); inside = lastX >= r.left && lastX <= r.right && lastY >= r.top && lastY <= r.bottom; } stopDrag(); noClick = true; setTimeout(() => { noClick = false; }, 80); if (inside) attach(o); }
      };
      const up = e => { track(e); if (!on) { end(false); return; } end(true); };   // a short tap is handled by the cell's own click
      const cancel = () => end(false);
      document.addEventListener('pointermove', onMove); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', cancel); document.addEventListener('touchmove', noScroll, { passive: false });
      if (touch) timer = setTimeout(begin, 220);
    }
    function stopDrag() { if (ghost) ghost.remove(); ghost = null; drag = null; const z = zone(); if (z) z.classList.remove('hot'); }
    const zone = () => box && box.querySelector('.tr-env');

    function bagGrid() {
      const cells = H.bagItems().filter(o => !attached(o.it)).map(o => {
        const el = H.cell(o.it, o.n, null, () => { if (noClick) return; ctx.beep(); attach(o); }, o.kind === 'gear' ? Profile.lvl(o.it.id) : 0);
        el.onpointerdown = e => startDrag(e, o, el); el.oncontextmenu = e => e.preventDefault(); return el;
      });
      return cells.length ? h('div', { class: 'lgshop' }, cells) : h('p', { class: 'au-empty' }, att.length ? 'Everything is in the envelope.' : 'Your Bag is empty.');
    }
    function line(a, i) {
      const it = a.it, stack = a.kind !== 'gear';
      const inp = H.noKeys(h('input', { class: 'tr-in', type: 'text', inputmode: 'numeric', maxlength: '7', value: a.price, placeholder: '0' }));
      inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 7); a.price = inp.value; sum(); };
      inp.onfocus = () => inp.select && inp.select();
      const cb = (cur, node) => h('div', { class: 'wbtn' + (a.cur === cur ? ' on' : ''), onclick: () => { ctx.beep(); a.cur = cur; draw(true); } }, node);
      const q = stack ? h('div', { class: 'tr-q' }, h('div', { class: 'wbtn', onclick: () => { ctx.beep(); a.qty = Math.max(1, a.qty - 1); draw(true); } }, '-'), h('b', null, '\u00d7' + H.fmt(a.qty)),
        h('div', { class: 'wbtn', onclick: () => { ctx.beep(); a.qty = Math.min(a.n, a.qty + 1); draw(true); } }, '+'), h('div', { class: 'wbtn', onclick: () => { ctx.beep(); a.qty = a.n; draw(true); } }, 'All')) : null;
      return h('div', { class: 'tr-line', style: '--rc:' + RARITY[it.rar].color },
        it.img ? h('img', { class: 'ic', src: it.img, alt: '', draggable: 'false' }) : null,
        h('b', null, it.name + (a.lvl > 0 ? ' +' + a.lvl : ''), h('small', null, stack ? 'You own \u00d7' + H.fmt(a.n) : RARITY[it.rar].name + ' ' + it.type)),
        q, h('div', { class: 'wbtn red tr-x', onclick: () => { ctx.beep(); att.splice(i, 1); draw(); } }, '\u2715'),
        h('div', { class: 'tr-pr' }, h('span', null, 'Price:'), h('div', { class: 'tr-cur' }, cb('chips', [H.chipImg(), ' Chips']), cb('coins', [h('i', { class: 'coinglyph' }), ' Coins'])), inp));
    }
    const sumEl = h('div', { class: 'lgc', style: 'text-align:center;min-height:18px' });
    function sum() {
      const tot = { chips: 0, coins: 0 }; for (const a of att) tot[a.cur] += (a.price | 0);
      const parts = []; if (tot.chips) parts.push(H.fmt(tot.chips) + ' chips'); if (tot.coins) parts.push(H.fmt(tot.coins) + ' coins');
      sumEl.textContent = !att.length ? '' : parts.length ? 'You will get: ' + parts.join(' + ') + ' (in your envelope after ' + to.name + ' pays)' : 'Everything is free: a gift for ' + to.name;
    }
    async function send() {
      if (busy || !att.length) return;
      for (const a of att) { if (!removable(a.it, a.qty)) return ctx.toast(a.it.name + ' is not in your Bag any more.'); }
      const items = att.map(a => ({ item: baseId(a.it.id), qty: a.kind === 'gear' ? 1 : a.qty, lvl: a.lvl, price: Math.max(0, (a.price | 0)), cur: a.cur }));
      busy = true; const gone = [];
      try {
        for (const a of att) { if (!H.removeFromBag(a.it, a.kind === 'gear' ? 1 : a.qty)) throw new Error(a.it.name + ' could not leave your Bag.'); gone.push(a); }   // out of the Bag FIRST (no copies), back if the server says no
        const j = await ctx.api('trade/send', { to: to.id, items });
        ctx.toast(j.n + (j.n === 1 ? ' item' : ' items') + ' sent to ' + to.name + '. If he cancels or does not claim in time, it comes back to your envelope.');
        try { ctx.nudge && ctx.nudge(); } catch (e) { } close();
      } catch (e) { for (const a of gone) H.addToBag(a.it, a.kind === 'gear' ? 1 : a.qty, a.lvl); H.fail(e); }
      busy = false; if (box && box.isConnected) draw();
    }
    function draw(keepBag) {
      const bagList = box.querySelector('.tr-bag .au-list'), sc = bagList ? bagList.scrollTop : 0, lsc = (box.querySelector('.tr-lines') || {}).scrollTop || 0;
      const lines = h('div', { class: 'tr-lines' }, att.length ? att.map(line) : h('p', { class: 'tr-empty' }, 'Drag items here from your Bag (or just tap them).'));
      const env = h('div', { class: 'tr-env' }, h('h4', null, 'Envelope for ' + to.name + (att.length ? ' (' + att.length + '/' + MAXL + ')' : '')), lines, sumEl);
      const bag = h('div', { class: 'tr-bag' }, h('div', { class: 'au-offh', style: 'margin:0 0 2px' }, 'Your Bag'), h('div', { class: 'au-list' }, bagGrid()));
      box.querySelector('.tr-wrap').replaceChildren(bag, env);
      const nl = box.querySelector('.tr-bag .au-list'); if (nl) nl.scrollTop = sc; lines.scrollTop = lsc; sum();
      const sendBtn = box.querySelector('.tr-send'); sendBtn.className = 'wbtn tr-send' + (att.length && !busy ? '' : ' off'); sendBtn.textContent = busy ? 'Sending...' : 'Send' + (att.length ? ' (' + att.length + ')' : '');
    }
    const title = h('div', { class: 'lgtitle' }, h('span', null, 'Send Items to ' + to.name), h('div', { class: 'lgx wbtn', onclick: () => { ctx.beep(); close(); } }, 'X'));
    box = h('div', { class: 'pop wood', style: 'z-index:70', onclick: e => { if (e.target === box) close(); } }, h('div', { class: 'wpnl lgw au-c', style: 'width:min(700px,98vw)' }, title,
      h('p', { class: 'au-mhint' }, 'Drag your items into the envelope, then choose chips or coins and a price for each one (0 = free). ' + to.name + ' opens his envelope and has 180 seconds to pay and claim. If he cancels or the time runs out, the item comes back to your envelope.'),
      h('div', { class: 'tr-wrap' }),
      h('div', { class: 'au-acts', style: 'position:static;background:none' }, h('div', { class: 'wbtn tr-send off', onclick: () => { ctx.beep(); send(); } }, 'Send'), h('div', { class: 'wbtn red', onclick: () => { ctx.beep(); close(); } }, 'Close'))));
    t.append(box); draw();
  }
  return { open };
})();
