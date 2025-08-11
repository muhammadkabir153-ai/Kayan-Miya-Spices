/* Kayan Miya PWA - Full version
   - Items have: name, purchaseCost (total), portionPrice, stock (initial portions), qtySold
   - Profit per item = qtySold * portionPrice - purchaseCost  (initially negative)
   - Debtors section: add, mark paid (delete), export
   - All data saved in localStorage
*/

const ITEMS_KEY = 'kayan_miya_items_v3';
const DEBTS_KEY = 'kayan_miya_debts_v1';

const DEFAULT_ITEMS = [
  { name: 'Attaruhu', purchaseCost: 1000, portionPrice: 50, stock: 100, qtySold: 0 },
  { name: 'Tumatur', purchaseCost: 1000, portionPrice: 150, stock: 50, qtySold: 0 },
  { name: 'Tattasai', purchaseCost: 1500, portionPrice: 100, stock: 80, qtySold: 0 },
  { name: 'Albasa me laushi', purchaseCost: 500, portionPrice: 50, stock: 60, qtySold: 0 },
  { name: 'Albasa', purchaseCost: 500, portionPrice: 50, stock: 60, qtySold: 0 },
  { name: 'Latas', purchaseCost: 500, portionPrice: 50, stock: 40, qtySold: 0 },
  { name: 'Alayyahu', purchaseCost: 300, portionPrice: 50, stock: 100, qtySold: 0 },
  { name: 'Spices Mix', purchaseCost: 400, portionPrice: 50, stock: 200, qtySold: 0 }
];

let items = load(ITEMS_KEY) || JSON.parse(JSON.stringify(DEFAULT_ITEMS));
let debts = load(DEBTS_KEY) || [];

function load(key){ try{ const r = localStorage.getItem(key); return r ? JSON.parse(r) : null; }catch(e){return null;} }
function save(key, v){ try{ localStorage.setItem(key, JSON.stringify(v)); }catch(e){console.error('save error', e);} }

function currency(n){ return '₦' + Number(n||0).toLocaleString(); }
function escape(s){ return String(s).replace(/[&<>"']/g, c=> ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"})[c]); }

/* render items */
function renderItems(){
  const tbody = document.querySelector('#itemsTable tbody');
  tbody.innerHTML = '';
  items.forEach((it, idx)=>{
    const totalSales = it.qtySold * it.portionPrice;
    const profit = (it.qtySold * it.portionPrice) - (it.purchaseCost || 0); // initial negative = -purchaseCost
    const tr = document.createElement('tr');
    tr.dataset.idx = idx;
    tr.innerHTML = `
      <td>${escape(it.name)}</td>
      <td>${currency(it.purchaseCost||0)}</td>
      <td>
        <input class="price-edit" data-idx="${idx}" type="number" value="${it.portionPrice||0}" min="0" step="1"/>
      </td>
      <td>${(it.stock==null)?'∞':it.stock}</td>
      <td>${it.qtySold||0}</td>
      <td class="right">${currency(totalSales)}</td>
      <td class="right">${currency(profit)}</td>
      <td class="right">
        <button class="small" data-action="sell" data-idx="${idx}">Sell +1</button>
        <button class="small" data-action="sell5" data-idx="${idx}">Sell ×5</button>
        <button class="small" data-action="editCost" data-idx="${idx}">Edit Cost</button>
        <button class="small" data-action="delete" data-idx="${idx}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  updateTotals();
  save(ITEMS_KEY, items);
}

/* render debts */
function renderDebts(){
  const tbody = document.querySelector('#debtsTable tbody');
  tbody.innerHTML = '';
  debts.forEach((d, i)=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${escape(d.name)}</td>
      <td>${currency(d.amount)}</td>
      <td>${escape(d.note||'')}</td>
      <td>
        <button class="small" data-action="paid" data-idx="${i}">Mark Paid</button>
        <button class="small" data-action="delDebt" data-idx="${i}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
  save(DEBTS_KEY, debts);
}

/* totals */
function updateTotals(){
  const tot = items.reduce((a,it)=>{
    a.qty += it.qtySold||0;
    a.sales += (it.qtySold||0)*(it.portionPrice||0);
    a.profit += (it.qtySold||0)*(it.portionPrice||0) - (it.purchaseCost||0);
    return a;
  }, {qty:0, sales:0, profit:0});
  document.getElementById('totalQty').textContent = tot.qty;
  document.getElementById('totalSales').textContent = currency(tot.sales);
  document.getElementById('totalProfit').textContent = currency(tot.profit);
}

/* actions for items */
function sellPortions(idx, count){
  const it = items[idx];
  if(!it) return;
  if(it.stock!=null){
    if(it.stock - count < 0){ alert('Not enough stock'); return; }
    it.stock -= count;
  }
  it.qtySold = (it.qtySold||0) + count;
  renderItems();
}

function handleItemAction(action, idx){
  const it = items[idx];
  if(!it) return;
  if(action === 'sell') sellPortions(idx, 1);
  else if(action === 'sell5') sellPortions(idx, 5);
  else if(action === 'editCost'){
    const v = prompt('Enter total purchase cost (₦):', it.purchaseCost||0);
    if(v!==null){ it.purchaseCost = Math.round(Number(v)||0); renderItems(); }
  }
  else if(action === 'delete'){ if(confirm('Delete this item?')){ items.splice(idx,1); renderItems(); } }
}

/* add item */
document.addEventListener('DOMContentLoaded', ()=>{
  document.getElementById('addBtn').addEventListener('click', ()=>{
    const name = document.getElementById('newName').value.trim();
    const purchaseCost = Math.round(Number(document.getElementById('newPurchaseCost').value) || 0);
    const portionPrice = Math.round(Number(document.getElementById('newPortionPrice').value) || 0);
    const stockVal = document.getElementById('newStock').value;
    const stock = stockVal === '' ? null : Math.max(0, Math.floor(Number(stockVal)||0));
    if(!name){ alert('Enter item name'); return; }
    items.push({ name, purchaseCost, portionPrice, stock, qtySold: 0 });
    document.getElementById('newName').value=''; document.getElementById('newPurchaseCost').value=''; document.getElementById('newPortionPrice').value=''; document.getElementById('newStock').value='';
    renderItems();
  });

  // table delegation for items
  document.querySelector('#itemsTable tbody').addEventListener('click', (ev)=>{
    const btn = ev.target.closest('button[data-action]');
    if(!btn) return;
    const idx = Number(btn.dataset.idx);
    const action = btn.dataset.action;
    handleItemAction(action, idx);
  });

  // price edit delegation
  document.querySelector('#itemsTable tbody').addEventListener('change', (ev)=>{
    const el = ev.target;
    if(el.matches('.price-edit')){
      const idx = Number(el.dataset.idx);
      items[idx].portionPrice = Math.max(0, Math.round(Number(el.value)||0));
      renderItems();
    }
  });

  // reset, clear, export actions
  document.getElementById('resetBtn').addEventListener('click', ()=>{
    if(!confirm('Reset sold counts to zero?')) return;
    items.forEach(it=> it.qtySold = 0);
    renderItems();
  });
  document.getElementById('clearAllBtn').addEventListener('click', ()=>{
    if(!confirm('Clear ALL data? This will remove items and debts.')) return;
    localStorage.removeItem(ITEMS_KEY); localStorage.removeItem(DEBTS_KEY);
    items = JSON.parse(JSON.stringify(DEFAULT_ITEMS)); debts = [];
    renderItems(); renderDebts();
  });
  document.getElementById('exportCsv').addEventListener('click', ()=>{
    const rows = [['name','purchaseCost','portionPrice','stock','qtySold','totalSales','profit']];
    items.forEach(it=> rows.push([it.name, it.purchaseCost||0, it.portionPrice||0, it.stock==null?'∞':it.stock, it.qtySold||0, (it.qtySold||0)*(it.portionPrice||0), (it.qtySold||0)*(it.portionPrice||0) - (it.purchaseCost||0)]));
    downloadCsv(rows, 'kayan_miya_items_'+ new Date().toISOString().slice(0,10) +'.csv');
  });

  // debts
  document.getElementById('addDebtor').addEventListener('click', ()=>{
    const name = document.getElementById('debtorName').value.trim();
    const amount = Math.round(Number(document.getElementById('debtorAmount').value) || 0);
    const note = document.getElementById('debtorNote').value.trim();
    if(!name || amount<=0){ alert('Enter debtor name and positive amount'); return; }
    debts.push({ name, amount, note, date: new Date().toISOString() });
    document.getElementById('debtorName').value=''; document.getElementById('debtorAmount').value=''; document.getElementById('debtorNote').value='';
    renderDebts();
  });

  document.querySelector('#debtsTable tbody').addEventListener('click', (ev)=>{
    const btn = ev.target.closest('button[data-action]'); if(!btn) return;
    const idx = Number(btn.dataset.idx); const action = btn.dataset.action;
    if(action === 'paid'){ if(confirm('Mark as paid and remove?')){ debts.splice(idx,1); renderDebts(); } }
    if(action === 'delDebt'){ if(confirm('Delete debt record?')){ debts.splice(idx,1); renderDebts(); } }
  });

  document.getElementById('exportDebts').addEventListener('click', ()=>{
    const rows = [['name','amount','note','date']]; debts.forEach(d=> rows.push([d.name, d.amount, d.note||'', d.date])); downloadCsv(rows, 'kayan_miya_debts_'+ new Date().toISOString().slice(0,10) +'.csv');
  });

  renderItems();
  renderDebts();
});

function downloadCsv(rows, filename){
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
