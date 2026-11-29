// Register Service Worker for PWA / Add to homescreen
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(err => {
      console.log('SW registration error:', err);
    });
  });
}

// PWA Install Prompt handling
let deferredPrompt;
const btnInstall = document.getElementById('btnInstall');

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (btnInstall) {
    btnInstall.style.display = 'inline-flex';
  }
});

btnInstall?.addEventListener('click', async () => {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      showToast('App installed to homescreen!');
    }
    deferredPrompt = null;
    btnInstall.style.display = 'none';
  } else {
    showToast('Use browser menu (⋮) -> "Add to Home screen"');
  }
});

// App State & Civil Presets
const PRESET_ITEMS = [
  { name: 'Kitchen Wall Tiles', unit: 'sq.ft', rate: 180 },
  { name: 'Bathroom Wall Tiles', unit: 'sq.ft', rate: 180 },
  { name: 'Toilet Wall Tiles', unit: 'sq.ft', rate: 180 },
  { name: 'Bathroom Flooring', unit: 'ls', rate: 7500 },
  { name: 'Toilet Flooring', unit: 'ls', rate: 3500 },
  { name: 'Plumbing Work', unit: 'ls', rate: 30000 },
  { name: 'Royal Paint / Colour', unit: 'ls', rate: 32000 },
  { name: 'Bedroom Window Sliding (with mosquito net)', unit: 'sq.ft', rate: 480 },
  { name: 'Electrical Wiring & Points', unit: 'pt', rate: 1200 },
  { name: 'Hall Flooring Tiles', unit: 'sq.ft', rate: 200 },
  { name: 'Kitchen Flooring Tiles', unit: 'sq.ft', rate: 200 },
  { name: 'Passage Flooring Tiles', unit: 'sq.ft', rate: 200 },
  { name: 'Bedroom Flooring Tiles', unit: 'sq.ft', rate: 200 },
  { name: 'Green Marble Door Frame', unit: 'nos', rate: 4500 },
  { name: 'POP / False Ceiling', unit: 'sq.ft', rate: 110 },
  { name: 'Waterproofing', unit: 'sq.ft', rate: 95 },
  { name: 'Brickwork 9 inch', unit: 'sq.ft', rate: 135 },
  { name: 'Internal Plaster', unit: 'sq.ft', rate: 45 }
];

// Profile storage
let contractorProfile = {
  name: 'Shree Interior Civil Contractor',
  phone: '8976676184',
  address: 'Mumbai, Maharashtra',
  gst: '',
  bank: 'UPI: 8976676184@upi'
};

// DOM Elements
const itemsBody = document.getElementById('itemsBody');
const btnAddRow = document.getElementById('btnAddRow');
const subTotalDisplay = document.getElementById('subTotalDisplay');
const grandTotalDisplay = document.getElementById('grandTotalDisplay');
const balanceDisplay = document.getElementById('balanceDisplay');
const discountAmountInput = document.getElementById('discountAmount');
const advancePaidInput = document.getElementById('advancePaid');
const itemCountBadge = document.getElementById('itemCountBadge');

const clientNameInput = document.getElementById('clientName');
const clientPhoneInput = document.getElementById('clientPhone');
const siteLocationInput = document.getElementById('siteLocation');
const quoteNumberInput = document.getElementById('quoteNumber');
const quoteDateInput = document.getElementById('quoteDate');
const quoteNotesInput = document.getElementById('quoteNotes');
const quoteTermsInput = document.getElementById('quoteTerms');

const btnQuickPresets = document.getElementById('btnQuickPresets');
const presetDrawer = document.getElementById('presetDrawer');
const btnClosePresets = document.getElementById('btnClosePresets');
const presetChips = document.getElementById('presetChips');

const btnSendWhatsApp = document.getElementById('btnSendWhatsApp');
const btnDownloadPDF = document.getElementById('btnDownloadPDF');
const btnSaveLocal = document.getElementById('btnSaveLocal');
const btnNew = document.getElementById('btnNew');
const btnHistory = document.getElementById('btnHistory');
const historyModal = document.getElementById('historyModal');
const btnCloseHistory = document.getElementById('btnCloseHistory');
const historyList = document.getElementById('historyList');

const profileModal = document.getElementById('profileModal');
const btnEditProfile = document.getElementById('btnEditProfile');
const btnCloseProfile = document.getElementById('btnCloseProfile');
const btnSaveProfile = document.getElementById('btnSaveProfile');

// Initialization
document.addEventListener('DOMContentLoaded', () => {
  loadProfile();
  initDateAndNumber();
  renderPresetChips();

  // Load sample / reference items matching user's image if first time
  const savedState = localStorage.getItem('last_draft_quote');
  if (savedState) {
    try {
      restoreQuote(JSON.parse(savedState));
    } catch (e) {
      loadReferenceSample();
    }
  } else {
    loadReferenceSample();
  }

  setupEventListeners();
  calculateTotals();
});

function initDateAndNumber() {
  const today = new Date().toISOString().split('T')[0];
  if (!quoteDateInput.value) {
    quoteDateInput.value = today;
  }
  if (!quoteNumberInput.value) {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    quoteNumberInput.value = `QT-${randomNum}`;
  }
}

function loadProfile() {
  const saved = localStorage.getItem('civil_contractor_profile');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed.name && parsed.name !== 'Samadhan Civil Contractors') {
        contractorProfile = parsed;
      } else {
        contractorProfile.name = 'Shree Interior Civil Contractor';
        contractorProfile.phone = '8976676184';
        contractorProfile.bank = 'UPI: 8976676184@upi';
        localStorage.setItem('civil_contractor_profile', JSON.stringify(contractorProfile));
      }
    } catch (e) {}
  } else {
    localStorage.setItem('civil_contractor_profile', JSON.stringify(contractorProfile));
  }
  document.getElementById('displayContractorName').textContent = contractorProfile.name || 'Shree Interior Civil Contractor';
  document.getElementById('displayContractorPhone').textContent = contractorProfile.phone ? `+91 ${contractorProfile.phone}` : '';
}

function saveProfileData() {
  contractorProfile.name = document.getElementById('profBusinessName').value.trim() || 'Civil Contractor';
  contractorProfile.phone = document.getElementById('profPhone').value.trim();
  contractorProfile.address = document.getElementById('profAddress').value.trim();
  contractorProfile.gst = document.getElementById('profGst').value.trim();
  contractorProfile.bank = document.getElementById('profBank').value.trim();

  localStorage.setItem('civil_contractor_profile', JSON.stringify(contractorProfile));
  loadProfile();
  profileModal.classList.add('hidden');
  showToast('Profile updated!');
}

function renderPresetChips() {
  presetChips.innerHTML = '';
  PRESET_ITEMS.forEach(item => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip-btn';
    chip.innerHTML = `<span>+ ${item.name}</span> <small style="color:#64748b;">(₹${item.rate})</small>`;
    chip.addEventListener('click', () => {
      addItemRow(item.name, 1, item.rate, item.unit);
      showToast(`Added: ${item.name}`);
    });
    presetChips.appendChild(chip);
  });
}

function loadReferenceSample() {
  clientNameInput.value = 'B 01 Vastu Vihar';
  clientPhoneInput.value = '9876543210';
  siteLocationInput.value = 'Flat B-01, Vastu Vihar Society';

  // Clear existing
  itemsBody.innerHTML = '';

  const sampleRows = [
    { name: 'Kitchen Wall Tiles', qty: 159, rate: 180, unit: 'sq.ft' },
    { name: 'Bathroom Wall Tiles', qty: 105, rate: 180, unit: 'sq.ft' },
    { name: 'Toilet Wall Tiles', qty: 104, rate: 180, unit: 'sq.ft' },
    { name: 'Bathroom Flooring', qty: 1, rate: 7500, unit: 'ls' },
    { name: 'Toilet Flooring', qty: 1, rate: 3500, unit: 'ls' },
    { name: 'Plumbing', qty: 1, rate: 30000, unit: 'ls' },
    { name: 'Royal Colour', qty: 1, rate: 32000, unit: 'ls' },
    { name: 'Bedroom Window Sliding with mosquito net', qty: 60, rate: 480, unit: 'sq.ft' },
    { name: 'Wiring', qty: 22, rate: 1200, unit: 'pt' },
    { name: 'Hall Flooring', qty: 130, rate: 200, unit: 'sq.ft' },
    { name: 'Kitchen Flooring', qty: 52.5, rate: 200, unit: 'sq.ft' },
    { name: 'Passage Flooring', qty: 28, rate: 200, unit: 'sq.ft' },
    { name: 'Bedroom Flooring', qty: 73.5, rate: 200, unit: 'sq.ft' },
    { name: 'Green Marble Frame', qty: 2, rate: 4500, unit: 'nos' }
  ];

  sampleRows.forEach(row => {
    addItemRow(row.name, row.qty, row.rate, row.unit);
  });
}

function addItemRow(name = '', qty = 1, rate = 0, unit = 'sq.ft') {
  const tr = document.createElement('tr');
  tr.className = 'item-row';

  tr.innerHTML = `
    <td>
      <input type="text" class="input-item-name" placeholder="Item name or work" value="${escapeHtml(name)}">
    </td>
    <td>
      <select class="input-item-unit">
        <option value="sq.ft" ${unit === 'sq.ft' ? 'selected' : ''}>sq.ft</option>
        <option value="ls" ${unit === 'ls' ? 'selected' : ''}>Lump-sum</option>
        <option value="nos" ${unit === 'nos' ? 'selected' : ''}>Nos</option>
        <option value="pt" ${unit === 'pt' ? 'selected' : ''}>Points</option>
        <option value="rft" ${unit === 'rft' ? 'selected' : ''}>R.Ft</option>
        <option value="brass" ${unit === 'brass' ? 'selected' : ''}>Brass</option>
        <option value="bags" ${unit === 'bags' ? 'selected' : ''}>Bags</option>
        <option value="days" ${unit === 'days' ? 'selected' : ''}>Days</option>
      </select>
    </td>
    <td>
      <input type="number" class="input-num input-item-qty" step="any" min="0" value="${qty}">
    </td>
    <td>
      <input type="number" class="input-num input-item-rate" step="any" min="0" value="${rate}">
    </td>
    <td class="cell-amount">
      ₹ 0.00
    </td>
    <td>
      <button type="button" class="btn-del-row" title="Delete Row">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
      </button>
    </td>
  `;

  // Row events
  const qtyInput = tr.querySelector('.input-item-qty');
  const rateInput = tr.querySelector('.input-item-rate');
  const nameInput = tr.querySelector('.input-item-name');
  const unitSelect = tr.querySelector('.input-item-unit');
  const delBtn = tr.querySelector('.btn-del-row');

  [qtyInput, rateInput].forEach(inp => {
    inp.addEventListener('input', () => {
      updateRowAmount(tr);
      calculateTotals();
    });
  });

  [nameInput, unitSelect].forEach(inp => {
    inp.addEventListener('input', () => {
      saveDraftDebounced();
    });
  });

  delBtn.addEventListener('click', () => {
    tr.remove();
    calculateTotals();
    saveDraftDebounced();
  });

  itemsBody.appendChild(tr);
  updateRowAmount(tr);
  calculateTotals();
  saveDraftDebounced();

  // Scroll into view if newly added
  if (itemsBody.children.length > 5) {
    tr.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function updateRowAmount(row) {
  const qty = parseFloat(row.querySelector('.input-item-qty').value) || 0;
  const rate = parseFloat(row.querySelector('.input-item-rate').value) || 0;
  const amount = qty * rate;
  row.querySelector('.cell-amount').textContent = formatINR(amount);
  row.dataset.amount = amount;
}

function calculateTotals() {
  const rows = itemsBody.querySelectorAll('tr.item-row');
  let subtotal = 0;
  let count = 0;

  rows.forEach(row => {
    const qty = parseFloat(row.querySelector('.input-item-qty').value) || 0;
    const rate = parseFloat(row.querySelector('.input-item-rate').value) || 0;
    const amt = qty * rate;
    subtotal += amt;
    count++;
  });

  const discount = parseFloat(discountAmountInput.value) || 0;
  const advance = parseFloat(advancePaidInput.value) || 0;

  const grandTotal = Math.max(0, subtotal - discount);
  const balance = Math.max(0, grandTotal - advance);

  subTotalDisplay.textContent = formatINR(subtotal);
  grandTotalDisplay.textContent = formatINR(grandTotal);
  balanceDisplay.textContent = formatINR(balance);
  itemCountBadge.textContent = `${count} ${count === 1 ? 'item' : 'items'}`;
}

function formatINR(val) {
  return '₹ ' + (val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function escapeHtml(text) {
  return (text || '').replace(/[&<>"']/g, function(m) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }[m];
  });
}

// WhatsApp Integration
function prepareWhatsAppMessage() {
  const clientName = clientNameInput.value.trim() || 'Client';
  const siteLocation = siteLocationInput.value.trim();
  const quoteNo = quoteNumberInput.value.trim() || 'QT';
  const quoteDate = quoteDateInput.value;

  const rows = itemsBody.querySelectorAll('tr.item-row');
  let itemsText = '';
  let subtotal = 0;

  rows.forEach((row, index) => {
    const name = row.querySelector('.input-item-name').value.trim() || `Item ${index + 1}`;
    const unit = row.querySelector('.input-item-unit').value;
    const qty = parseFloat(row.querySelector('.input-item-qty').value) || 0;
    const rate = parseFloat(row.querySelector('.input-item-rate').value) || 0;
    const amount = qty * rate;
    subtotal += amount;

    itemsText += `${index + 1}. *${name}*\n   ${qty} ${unit} × ₹${rate} = *₹${amount.toLocaleString('en-IN')}*\n`;
  });

  const discount = parseFloat(discountAmountInput.value) || 0;
  const advance = parseFloat(advancePaidInput.value) || 0;
  const grandTotal = Math.max(0, subtotal - discount);
  const balance = Math.max(0, grandTotal - advance);
  const notes = quoteNotesInput.value.trim();
  const terms = quoteTermsInput.value.trim();

  let msg = `*📋 CIVIL WORK QUOTATION*\n`;
  msg += `*${contractorProfile.name}*\n`;
  if (contractorProfile.phone) msg += `📞 Contact: +91 ${contractorProfile.phone}\n`;
  msg += `------------------------------------\n`;
  msg += `*Quote Ref:* ${quoteNo}\n`;
  msg += `*Date:* ${quoteDate}\n`;
  msg += `*Client Name:* ${clientName}\n`;
  if (siteLocation) msg += `*Site:* ${siteLocation}\n`;
  msg += `------------------------------------\n`;
  msg += `*BILLED / ESTIMATED ITEMS:*\n\n`;
  msg += itemsText;
  msg += `------------------------------------\n`;
  msg += `*Subtotal:* ₹${subtotal.toLocaleString('en-IN')}\n`;
  if (discount > 0) msg += `*Discount / Concession:* -₹${discount.toLocaleString('en-IN')}\n`;
  msg += `*GRAND TOTAL: ₹${grandTotal.toLocaleString('en-IN')}*\n`;
  if (advance > 0) msg += `*Advance Paid:* ₹${advance.toLocaleString('en-IN')}\n`;
  msg += `*BALANCE DUE: ₹${balance.toLocaleString('en-IN')}*\n`;
  msg += `------------------------------------\n`;

  if (contractorProfile.bank) {
    msg += `💳 *Payment Details:* ${contractorProfile.bank}\n\n`;
  }

  if (notes) {
    msg += `*Note:* ${notes}\n\n`;
  }

  if (terms) {
    msg += `*Terms & Conditions:*\n${terms}\n\n`;
  }

  msg += `_Thank you for your business!_`;
  return msg;
}

function sendToWhatsApp() {
  const clientName = clientNameInput.value.trim();
  const rawPhone = clientPhoneInput.value.trim().replace(/\D/g, '');

  if (!clientName) {
    showToast('Please enter Customer / Site name');
    clientNameInput.focus();
    return;
  }

  if (!rawPhone || rawPhone.length < 10) {
    showToast('Please enter valid 10-digit mobile number');
    clientPhoneInput.focus();
    return;
  }

  const phoneWithCode = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
  const message = prepareWhatsAppMessage();
  const encodedMsg = encodeURIComponent(message);

  // Auto save to history
  saveToHistory();

  // Open WhatsApp via direct API URL (works on mobile app or web)
  const waUrl = `https://api.whatsapp.com/send?phone=${phoneWithCode}&text=${encodedMsg}`;
  window.open(waUrl, '_blank');
}

// PDF Generation using jsPDF
function generatePDF() {
  const { jsPDF } = window.jspdf;
  if (!jsPDF) {
    showToast('PDF library loading... please retry in a second');
    return;
  }

  const doc = new jsPDF();
  const clientName = clientNameInput.value.trim() || 'Customer';
  const siteLocation = siteLocationInput.value.trim();
  const phone = clientPhoneInput.value.trim();
  const quoteNo = quoteNumberInput.value.trim() || 'QT-101';
  const quoteDate = quoteDateInput.value;

  // Header Banner
  doc.setFillColor(25, 118, 210);
  doc.rect(0, 0, 210, 24, 'F');

  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(contractorProfile.name.toUpperCase(), 14, 15);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('CIVIL ESTIMATE / QUOTATION', 196, 15, { align: 'right' });

  // Contractor details
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  let y = 30;
  if (contractorProfile.address) {
    doc.text(contractorProfile.address, 14, y);
    y += 5;
  }
  if (contractorProfile.phone) {
    doc.text(`Phone: +91 ${contractorProfile.phone}`, 14, y);
    y += 5;
  }
  if (contractorProfile.gst) {
    doc.text(`GST: ${contractorProfile.gst}`, 14, y);
    y += 5;
  }

  // Client Details Box
  doc.setDrawColor(220, 225, 230);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, y, 182, 22, 2, 2, 'FD');

  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Client: ${clientName}`, 18, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Phone: +91 ${phone}`, 18, y + 13);
  if (siteLocation) {
    doc.text(`Site: ${siteLocation}`, 18, y + 18);
  }

  doc.setFont('helvetica', 'bold');
  doc.text(`Quote No: ${quoteNo}`, 130, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.text(`Date: ${quoteDate}`, 130, y + 13);

  y += 28;

  // Prepare table data
  const rows = itemsBody.querySelectorAll('tr.item-row');
  const tableData = [];
  let subtotal = 0;

  rows.forEach((row, i) => {
    const name = row.querySelector('.input-item-name').value.trim() || `Item ${i + 1}`;
    const unit = row.querySelector('.input-item-unit').value;
    const qty = parseFloat(row.querySelector('.input-item-qty').value) || 0;
    const rate = parseFloat(row.querySelector('.input-item-rate').value) || 0;
    const amt = qty * rate;
    subtotal += amt;

    tableData.push([
      i + 1,
      name,
      `${qty} ${unit}`,
      rate.toFixed(2),
      amt.toFixed(2)
    ]);
  });

  const discount = parseFloat(discountAmountInput.value) || 0;
  const advance = parseFloat(advancePaidInput.value) || 0;
  const grandTotal = Math.max(0, subtotal - discount);
  const balance = Math.max(0, grandTotal - advance);

  doc.autoTable({
    startY: y,
    head: [['#', 'Item / Work Description', 'Qty & Unit', 'Rate (INR)', 'Amount (INR)']],
    body: tableData,
    theme: 'grid',
    headStyles: { fillColor: [241, 245, 249], textColor: [51, 65, 85], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 92 },
      2: { cellWidth: 26, halign: 'center' },
      3: { cellWidth: 24, halign: 'right' },
      4: { cellWidth: 30, halign: 'right' }
    },
    styles: { fontSize: 8.5, cellPadding: 2.5 }
  });

  let finalY = doc.lastAutoTable.finalY + 8;

  // Totals Box on Right
  doc.setFontSize(9);
  doc.text('Subtotal:', 140, finalY);
  doc.text(`INR ${subtotal.toFixed(2)}`, 196, finalY, { align: 'right' });

  if (discount > 0) {
    finalY += 5;
    doc.text('Discount:', 140, finalY);
    doc.text(`- INR ${discount.toFixed(2)}`, 196, finalY, { align: 'right' });
  }

  finalY += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(25, 118, 210);
  doc.text('Grand Total:', 140, finalY);
  doc.text(`INR ${grandTotal.toFixed(2)}`, 196, finalY, { align: 'right' });

  if (advance > 0) {
    finalY += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(80, 80, 80);
    doc.text('Advance Received:', 140, finalY);
    doc.text(`INR ${advance.toFixed(2)}`, 196, finalY, { align: 'right' });
  }

  finalY += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(5, 150, 105);
  doc.text('Balance Due:', 140, finalY);
  doc.text(`INR ${balance.toFixed(2)}`, 196, finalY, { align: 'right' });

  // Terms and Bank Details on left
  finalY += 10;
  if (finalY > 250) {
    doc.addPage();
    finalY = 20;
  }

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  if (contractorProfile.bank) {
    doc.text('Bank / UPI Details:', 14, finalY);
    doc.setFont('helvetica', 'normal');
    doc.text(contractorProfile.bank, 14, finalY + 4);
    finalY += 10;
  }

  const terms = quoteTermsInput.value.trim();
  if (terms) {
    doc.setFont('helvetica', 'bold');
    doc.text('Terms & Conditions:', 14, finalY);
    doc.setFont('helvetica', 'normal');
    const splitTerms = doc.splitTextToSize(terms, 180);
    doc.text(splitTerms, 14, finalY + 4);
  }

  doc.save(`${quoteNo}_${clientName.replace(/\s+/g, '_')}.pdf`);
  showToast('PDF downloaded!');
}

// Storage and History
function getCurrentQuoteObject() {
  const rows = [];
  itemsBody.querySelectorAll('tr.item-row').forEach(row => {
    rows.push({
      name: row.querySelector('.input-item-name').value,
      unit: row.querySelector('.input-item-unit').value,
      qty: parseFloat(row.querySelector('.input-item-qty').value) || 0,
      rate: parseFloat(row.querySelector('.input-item-rate').value) || 0
    });
  });

  return {
    id: quoteNumberInput.value || Date.now(),
    date: quoteDateInput.value,
    clientName: clientNameInput.value,
    clientPhone: clientPhoneInput.value,
    siteLocation: siteLocationInput.value,
    discount: discountAmountInput.value,
    advance: advancePaidInput.value,
    notes: quoteNotesInput.value,
    terms: quoteTermsInput.value,
    items: rows,
    timestamp: new Date().toISOString()
  };
}

let saveTimer;
function saveDraftDebounced() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    localStorage.setItem('last_draft_quote', JSON.stringify(getCurrentQuoteObject()));
  }, 400);
}

function saveToHistory() {
  const quote = getCurrentQuoteObject();
  let history = [];
  try {
    history = JSON.parse(localStorage.getItem('quote_history') || '[]');
  } catch (e) {}

  // Check if exists, update or prepend
  const existingIdx = history.findIndex(h => h.id === quote.id);
  if (existingIdx >= 0) {
    history[existingIdx] = quote;
  } else {
    history.unshift(quote);
  }

  if (history.length > 30) history = history.slice(0, 30);
  localStorage.setItem('quote_history', JSON.stringify(history));
}

function restoreQuote(q) {
  if (!q) return;
  quoteNumberInput.value = q.id || 'QT-101';
  quoteDateInput.value = q.date || '';
  clientNameInput.value = q.clientName || '';
  clientPhoneInput.value = q.clientPhone || '';
  siteLocationInput.value = q.siteLocation || '';
  discountAmountInput.value = q.discount || 0;
  advancePaidInput.value = q.advance || 0;
  if (q.notes !== undefined) quoteNotesInput.value = q.notes;
  if (q.terms !== undefined) quoteTermsInput.value = q.terms;

  itemsBody.innerHTML = '';
  if (q.items && q.items.length) {
    q.items.forEach(it => addItemRow(it.name, it.qty, it.rate, it.unit));
  } else {
    addItemRow('', 1, 0, 'sq.ft');
  }
}

function renderHistory() {
  let history = [];
  try {
    history = JSON.parse(localStorage.getItem('quote_history') || '[]');
  } catch (e) {}

  historyList.innerHTML = '';
  if (!history.length) {
    historyList.innerHTML = '<p style="text-align:center; color:#94a3b8; padding:20px;">No saved quotes yet.</p>';
    return;
  }

  history.forEach(item => {
    let total = 0;
    (item.items || []).forEach(it => { total += (it.qty * it.rate); });
    total = Math.max(0, total - (parseFloat(item.discount) || 0));

    const div = document.createElement('div');
    div.className = 'history-item';
    div.innerHTML = `
      <div class="hist-info">
        <span class="hist-client">${escapeHtml(item.clientName || 'Untitled')}</span>
        <span class="hist-meta">${item.id} • ${item.date}</span>
        <span class="hist-total">₹ ${total.toLocaleString('en-IN')}</span>
      </div>
      <div class="hist-actions">
        <button class="btn-hist-load" data-id="${item.id}">Load</button>
        <button class="btn-hist-del" data-id="${item.id}">Delete</button>
      </div>
    `;

    div.querySelector('.btn-hist-load').addEventListener('click', () => {
      restoreQuote(item);
      historyModal.classList.add('hidden');
      showToast(`Loaded ${item.id}`);
      calculateTotals();
    });

    div.querySelector('.btn-hist-del').addEventListener('click', () => {
      let filtered = history.filter(h => h.id !== item.id);
      localStorage.setItem('quote_history', JSON.stringify(filtered));
      renderHistory();
      showToast('Deleted from history');
    });

    historyList.appendChild(div);
  });
}

function setupEventListeners() {
  btnAddRow.addEventListener('click', () => {
    addItemRow('', 1, 0, 'sq.ft');
  });

  btnQuickPresets.addEventListener('click', () => {
    presetDrawer.classList.toggle('hidden');
  });

  btnClosePresets.addEventListener('click', () => {
    presetDrawer.classList.add('hidden');
  });

  discountAmountInput.addEventListener('input', () => {
    calculateTotals();
    saveDraftDebounced();
  });

  advancePaidInput.addEventListener('input', () => {
    calculateTotals();
    saveDraftDebounced();
  });

  [clientNameInput, clientPhoneInput, siteLocationInput, quoteNumberInput, quoteDateInput, quoteNotesInput, quoteTermsInput].forEach(inp => {
    inp.addEventListener('input', saveDraftDebounced);
  });

  btnSendWhatsApp.addEventListener('click', sendToWhatsApp);
  btnDownloadPDF.addEventListener('click', generatePDF);

  btnSaveLocal.addEventListener('click', () => {
    saveToHistory();
    saveDraftDebounced();
    showToast('Quotation saved successfully!');
  });

  btnNew.addEventListener('click', () => {
    if (confirm('Start a new quotation? Current draft is saved.')) {
      saveToHistory();
      clientNameInput.value = '';
      clientPhoneInput.value = '';
      siteLocationInput.value = '';
      discountAmountInput.value = 0;
      advancePaidInput.value = 0;
      initDateAndNumber();
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      quoteNumberInput.value = `QT-${randomNum}`;
      itemsBody.innerHTML = '';
      addItemRow('', 1, 0, 'sq.ft');
      calculateTotals();
      showToast('New quotation created');
    }
  });

  btnHistory.addEventListener('click', () => {
    renderHistory();
    historyModal.classList.remove('hidden');
  });

  btnCloseHistory.addEventListener('click', () => {
    historyModal.classList.add('hidden');
  });

  btnEditProfile.addEventListener('click', () => {
    document.getElementById('profBusinessName').value = contractorProfile.name || '';
    document.getElementById('profPhone').value = contractorProfile.phone || '';
    document.getElementById('profAddress').value = contractorProfile.address || '';
    document.getElementById('profGst').value = contractorProfile.gst || '';
    document.getElementById('profBank').value = contractorProfile.bank || '';
    profileModal.classList.remove('hidden');
  });

  btnCloseProfile.addEventListener('click', () => {
    profileModal.classList.add('hidden');
  });

  btnSaveProfile.addEventListener('click', saveProfileData);
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 2400);
}
