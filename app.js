// Register Service Worker for PWA / Add to homescreen
if ('serviceWorker' in navigator) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
      reg.update();
    }).catch(err => {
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

// Clear preset list - User requested no preset items
const PRESET_ITEMS = [];

// Preload logo for PDF
let logoBase64 = null;
const imgPreload = new Image();
imgPreload.crossOrigin = 'anonymous';
imgPreload.src = 'logo.jpg';
imgPreload.onload = () => {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = imgPreload.naturalWidth || imgPreload.width;
    canvas.height = imgPreload.naturalHeight || imgPreload.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(imgPreload, 0, 0);
    logoBase64 = canvas.toDataURL('image/jpeg', 0.85);
  } catch (e) {
    console.log('Logo canvas conversion error:', e);
  }
};

// Profile storage
let contractorProfile = {
  name: 'Shree Interior Civil Contractor',
  phone: '8976676184',
  email: 'shree.interior.pvt@gmail.com',
  address: 'Mumbai, Maharashtra',
  gst: '',
  bank: ''
};

// DOM Elements
const itemsBody = document.getElementById('itemsBody');
const btnAddRow = document.getElementById('btnAddRow');
const subTotalDisplay = document.getElementById('subTotalDisplay');
const grandTotalDisplay = document.getElementById('grandTotalDisplay');
const discountPercentInput = document.getElementById('discountPercent');
const discountAmountRow = document.getElementById('discountAmountRow');
const discountAmountDisplay = document.getElementById('discountAmountDisplay');
const itemCountBadge = document.getElementById('itemCountBadge');

const clientNameInput = document.getElementById('clientName');
const clientPhoneInput = document.getElementById('clientPhone');
const siteLocationInput = document.getElementById('siteLocation');
const quoteNumberInput = document.getElementById('quoteNumber');
const quoteDateInput = document.getElementById('quoteDate');
const quoteNotesInput = document.getElementById('quoteNotes');
const quoteTermsInput = document.getElementById('quoteTerms');

const btnSendWhatsApp = document.getElementById('btnSendWhatsApp');
const btnDownloadPDF = document.getElementById('btnDownloadPDF');
const btnSaveLocal = document.getElementById('btnSaveLocal');
const btnNew = document.getElementById('btnNew');
const btnBackHome = document.getElementById('btnBackHome');
const navTitle = document.getElementById('navTitle');

const homeScreen = document.getElementById('homeScreen');
const editorScreen = document.getElementById('editorScreen');
const btnMakeNewQuote = document.getElementById('btnMakeNewQuote');
const homeQuotesList = document.getElementById('homeQuotesList');
const homeQuoteCount = document.getElementById('homeQuoteCount');
const searchQuotesInput = document.getElementById('searchQuotes');
const draftBanner = document.getElementById('draftBanner');
const draftBannerText = document.getElementById('draftBannerText');
const btnResumeDraft = document.getElementById('btnResumeDraft');
const btnDiscardDraft = document.getElementById('btnDiscardDraft');

const historyModal = document.getElementById('historyModal');
const btnCloseHistory = document.getElementById('btnCloseHistory');
const historyList = document.getElementById('historyList');

const profileModal = document.getElementById('profileModal');
const btnEditProfile = document.getElementById('btnEditProfile');
const btnCloseProfile = document.getElementById('btnCloseProfile');
const btnSaveProfile = document.getElementById('btnSaveProfile');

const DEFAULT_TERMS = `1. Quotation valid for 30 days from date of issue.
2. Payment System: 50% Advance with work order, 30% on Running work, and 20% on Completion (Negotiable).
3. Any extra work or material variation beyond the agreed scope will be charged as per actuals.`;

// Initialization
document.addEventListener('DOMContentLoaded', () => {
  loadProfile();
  setupEventListeners();

  // Clean up old sample draft if present
  const savedState = localStorage.getItem('last_draft_quote');
  if (savedState) {
    try {
      const parsed = JSON.parse(savedState);
      if (parsed.clientName === 'B 01 Vastu Vihar') {
        localStorage.removeItem('last_draft_quote');
      }
    } catch (e) {}
  }

  // Always start on the Startup / Home Screen showing all previous quotations
  showHomeScreen();
});

function showHomeScreen() {
  homeScreen.classList.remove('hidden');
  editorScreen.classList.add('hidden');
  btnBackHome.classList.add('hidden');
  btnNew.classList.add('hidden');
  navTitle.textContent = 'Quotations';
  renderHomeQuotes();
  updateDraftBanner();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function showEditorScreen(title = 'Quotation') {
  homeScreen.classList.add('hidden');
  editorScreen.classList.remove('hidden');
  btnBackHome.classList.remove('hidden');
  btnNew.classList.remove('hidden');
  navTitle.textContent = title;
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function startNewQuotation() {
  initEmptyForm();
  quoteNumberInput.value = '';
  quoteDateInput.value = '';
  initDateAndNumber();
  calculateTotals();
  localStorage.removeItem('last_draft_quote');
  showEditorScreen('New Quotation');
  setTimeout(() => clientNameInput.focus(), 100);
}

function hasQuoteContent(q) {
  if (!q) return false;
  if ((q.clientName || '').trim() || (q.clientPhone || '').trim() || (q.siteLocation || '').trim()) {
    return true;
  }
  return (q.items || []).some(it => (it.name || '').trim() || (parseFloat(it.qty) || 0) > 0 || (parseFloat(it.rate) || 0) > 0);
}

function updateDraftBanner() {
  const savedState = localStorage.getItem('last_draft_quote');
  if (!savedState) {
    draftBanner.classList.add('hidden');
    return;
  }
  try {
    const draft = JSON.parse(savedState);
    if (!hasQuoteContent(draft)) {
      draftBanner.classList.add('hidden');
      return;
    }
    const history = getQuoteHistory();
    const existing = history.find(h => String(h.id) === String(draft.id));
    // Hide banner if draft matches what's already saved in history
    if (existing && JSON.stringify({ ...existing, timestamp: '' }) === JSON.stringify({ ...draft, timestamp: '' })) {
      draftBanner.classList.add('hidden');
      return;
    }
    const label = (draft.clientName || '').trim() || draft.id || 'Untitled Quote';
    draftBannerText.textContent = `${label} (${draft.id || 'Draft'})`;
    draftBanner.classList.remove('hidden');
  } catch (e) {
    draftBanner.classList.add('hidden');
  }
}

function initEmptyForm() {
  clientNameInput.value = '';
  clientPhoneInput.value = '';
  siteLocationInput.value = '';
  quoteNotesInput.value = '';
  discountPercentInput.value = '';
  quoteTermsInput.value = DEFAULT_TERMS;
  itemsBody.innerHTML = '';
  // Start with 3 clean empty rows for quick entry without default numbers
  addItemRow('', '', '', 'sq.ft');
  addItemRow('', '', '', 'sq.ft');
  addItemRow('', '', '', 'sq.ft');
}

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
        contractorProfile = Object.assign({}, contractorProfile, parsed);
        contractorProfile.email = contractorProfile.email || 'shree.interior.pvt@gmail.com';
      } else {
        contractorProfile.name = 'Shree Interior Civil Contractor';
        contractorProfile.phone = '8976676184';
        contractorProfile.email = 'shree.interior.pvt@gmail.com';
        contractorProfile.bank = '';
        localStorage.setItem('civil_contractor_profile', JSON.stringify(contractorProfile));
      }
    } catch (e) {}
  } else {
    localStorage.setItem('civil_contractor_profile', JSON.stringify(contractorProfile));
  }
  contractorProfile.bank = '';
  contractorProfile.email = 'shree.interior.pvt@gmail.com';
  localStorage.setItem('civil_contractor_profile', JSON.stringify(contractorProfile));

  document.getElementById('displayContractorName').textContent = contractorProfile.name || 'Shree Interior Civil Contractor';
  const phoneText = contractorProfile.phone ? `+91 ${contractorProfile.phone}` : '';
  const emailText = contractorProfile.email ? ` • ${contractorProfile.email}` : '';
  document.getElementById('displayContractorPhone').textContent = phoneText + emailText;
}

function saveProfileData() {
  contractorProfile.name = document.getElementById('profBusinessName').value.trim() || 'Shree Interior Civil Contractor';
  contractorProfile.phone = document.getElementById('profPhone').value.trim() || '8976676184';
  contractorProfile.email = document.getElementById('profEmail').value.trim() || 'shree.interior.pvt@gmail.com';
  contractorProfile.address = document.getElementById('profAddress').value.trim();
  contractorProfile.gst = document.getElementById('profGst').value.trim();
  contractorProfile.bank = '';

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

function addItemRow(name = '', qty = '', rate = '', unit = 'sq.ft') {
  const tr = document.createElement('tr');
  tr.className = 'item-row';

  const qtyVal = (qty === 0 || qty === '0') ? '' : qty;
  const rateVal = (rate === 0 || rate === '0') ? '' : rate;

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
      <input type="number" class="input-num input-item-qty" placeholder="Qty" step="any" min="0" value="${qtyVal}">
    </td>
    <td>
      <input type="number" class="input-num input-item-rate" placeholder="Rate" step="any" min="0" value="${rateVal}">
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
    if (row.querySelector('.input-item-name').value.trim() || qty > 0 || rate > 0) {
      count++;
    }
  });

  const discountPercent = parseFloat(discountPercentInput.value) || 0;
  const discountAmount = discountPercent > 0 ? (subtotal * discountPercent) / 100 : 0;
  const grandTotal = Math.max(0, subtotal - discountAmount);

  subTotalDisplay.textContent = formatINR(subtotal);
  grandTotalDisplay.textContent = formatINR(grandTotal);
  itemCountBadge.textContent = `${count} ${count === 1 ? 'item' : 'items'}`;

  if (discountPercent > 0) {
    discountAmountRow.style.display = 'flex';
    discountAmountDisplay.textContent = `- ₹ ${discountAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${discountPercent}%)`;
  } else {
    discountAmountRow.style.display = 'none';
  }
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

// PDF Document Generator Helper
function createPDFDoc() {
  const { jsPDF } = window.jspdf;
  if (!jsPDF) return null;

  const doc = new jsPDF();
  const clientName = clientNameInput.value.trim() || 'Customer';
  const siteLocation = siteLocationInput.value.trim();
  const phone = clientPhoneInput.value.trim();
  const quoteNo = quoteNumberInput.value.trim() || 'QT-101';
  const quoteDate = quoteDateInput.value;

  // Header Banner with Theme Red Matching Shree Logo (#870e19)
  doc.setFillColor(135, 14, 25);
  doc.rect(0, 0, 210, 30, 'F');

  // Embed logo image if loaded
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'JPEG', 14, 3, 40, 24);
    } catch (e) {
      console.log('Error adding logo to PDF:', e);
    }
  }

  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  const titleX = logoBase64 ? 58 : 14;
  doc.text(contractorProfile.name.toUpperCase(), titleX, 13);

  // Right side: ONLY "QUOTATION"
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('QUOTATION', 196, 13, { align: 'right' });

  // Phone and Email under company name in banner
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`+91 ${contractorProfile.phone || '8976676184'}`, titleX, 19);
  doc.text(`Email: ${contractorProfile.email || 'shree.interior.pvt@gmail.com'}`, titleX, 25);

  // Contractor details below banner
  doc.setFontSize(8.5);
  doc.setTextColor(100, 100, 100);
  let y = 35;
  if (contractorProfile.address) {
    doc.text(contractorProfile.address, 14, y);
    y += 5;
  }
  if (contractorProfile.gst) {
    doc.text(`GST: ${contractorProfile.gst}`, 14, y);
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
  if (phone) {
    doc.text(`Phone: +91 ${phone}`, 18, y + 13);
  }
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
  let itemIndex = 1;

  rows.forEach((row) => {
    const name = row.querySelector('.input-item-name').value.trim();
    const unit = row.querySelector('.input-item-unit').value;
    const qty = parseFloat(row.querySelector('.input-item-qty').value) || 0;
    const rate = parseFloat(row.querySelector('.input-item-rate').value) || 0;
    const amt = qty * rate;

    if (!name && amt === 0) return;

    subtotal += amt;
    tableData.push([
      itemIndex,
      name || `Item ${itemIndex}`,
      `${qty || 1} ${unit}`,
      rate ? rate.toFixed(2) : '0.00',
      amt.toFixed(2)
    ]);
    itemIndex++;
  });

  const discountPercent = parseFloat(discountPercentInput.value) || 0;
  const discountAmount = discountPercent > 0 ? (subtotal * discountPercent) / 100 : 0;
  const grandTotal = Math.max(0, subtotal - discountAmount);

  doc.autoTable({
    startY: y,
    head: [['#', 'Item / Work Description', 'Qty & Unit', 'Rate (INR)', 'Amount (INR)']],
    body: tableData.length ? tableData : [['1', 'General Work', '1 ls', '0.00', '0.00']],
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

  // ONLY print discount if a discount percentage is actually given (> 0)
  if (discountPercent > 0) {
    finalY += 5;
    doc.setTextColor(220, 38, 38);
    doc.text(`Discount (${discountPercent}%):`, 140, finalY);
    doc.text(`- INR ${discountAmount.toFixed(2)}`, 196, finalY, { align: 'right' });
    doc.setTextColor(30, 41, 59);
  }

  finalY += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(135, 14, 25);
  doc.text('Grand Total:', 140, finalY);
  doc.text(`INR ${grandTotal.toFixed(2)}`, 196, finalY, { align: 'right' });

  // Terms and details
  finalY += 10;
  if (finalY > 250) {
    doc.addPage();
    finalY = 20;
  }

  const terms = quoteTermsInput.value.trim();
  if (terms) {
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('Terms & Conditions:', 14, finalY);
    doc.setFont('helvetica', 'normal');
    const splitTerms = doc.splitTextToSize(terms, 180);
    doc.text(splitTerms, 14, finalY + 4);
  }

  return { doc, filename: `${quoteNo}_${clientName.replace(/\s+/g, '_')}.pdf` };
}

// Download PDF button handler
function generatePDF() {
  const result = createPDFDoc();
  if (!result) {
    showToast('PDF library loading... please retry in a second');
    return;
  }
  result.doc.save(result.filename);
  showToast('PDF downloaded!');
}

// WhatsApp Integration - Share PDF file directly
async function sendToWhatsApp() {
  const clientName = clientNameInput.value.trim();
  const rawPhone = clientPhoneInput.value.trim().replace(/\D/g, '');

  if (!clientName) {
    showToast('Please enter Customer / Site name');
    clientNameInput.focus();
    return;
  }

  const pdfResult = createPDFDoc();
  if (!pdfResult) {
    showToast('Error generating PDF. Please retry.');
    return;
  }

  // Auto save to history
  saveToHistory();

  const pdfBlob = pdfResult.doc.output('blob');
  const pdfFile = new File([pdfBlob], pdfResult.filename, { type: 'application/pdf' });

  const shareText = `Quotation from ${contractorProfile.name} for ${clientName}`;

  // Try Native Web Share API with PDF file attachment (mobile Chrome, Safari, Android, iPhone)
  if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
    try {
      await navigator.share({
        files: [pdfFile],
        title: `Quotation - ${contractorProfile.name}`,
        text: shareText
      });
      showToast('Shared quotation PDF via WhatsApp / Apps!');
      return;
    } catch (err) {
      if (err.name === 'AbortError') {
        // User cancelled share dialog
        return;
      }
      console.log('Share API error fallback:', err);
    }
  }

  // Fallback for desktop browsers / platforms where direct file sharing is restricted by browser security:
  // 1. Download the PDF directly so the contractor has it ready
  pdfResult.doc.save(pdfResult.filename);

  // 2. Open WhatsApp chat with that client and notify the contractor to attach the downloaded PDF
  if (rawPhone && rawPhone.length >= 10) {
    const phoneWithCode = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const msg = encodeURIComponent(`*${contractorProfile.name}*\nHello ${clientName}, please find the attached civil quotation PDF document.`);
    const waUrl = `https://api.whatsapp.com/send?phone=${phoneWithCode}&text=${msg}`;
    showToast('PDF downloaded! Opening WhatsApp to attach file...');
    setTimeout(() => {
      window.open(waUrl, '_blank');
    }, 400);
  } else {
    showToast('PDF downloaded! Select contact in WhatsApp to send.');
    window.open('https://api.whatsapp.com/', '_blank');
  }
}

// Storage and History
function getQuoteHistory() {
  try {
    return JSON.parse(localStorage.getItem('quote_history') || '[]');
  } catch (e) {
    return [];
  }
}

function computeQuoteSummary(item) {
  let subtotal = 0;
  let validCount = 0;
  (item.items || []).forEach(it => {
    const qty = parseFloat(it.qty) || 0;
    const rate = parseFloat(it.rate) || 0;
    const amt = qty * rate;
    subtotal += amt;
    if ((it.name || '').trim() || qty > 0 || rate > 0) {
      validCount++;
    }
  });
  const pct = parseFloat(item.discountPercent);
  let total = subtotal;
  if (!isNaN(pct) && pct > 0) {
    total = Math.max(0, subtotal - (subtotal * pct) / 100);
  } else if (item.discount) {
    total = Math.max(0, subtotal - (parseFloat(item.discount) || 0));
  }
  return { subtotal, total, validCount };
}

function getCurrentQuoteObject() {
  const rows = [];
  itemsBody.querySelectorAll('tr.item-row').forEach(row => {
    rows.push({
      name: row.querySelector('.input-item-name').value,
      unit: row.querySelector('.input-item-unit').value,
      qty: row.querySelector('.input-item-qty').value,
      rate: row.querySelector('.input-item-rate').value
    });
  });

  return {
    id: quoteNumberInput.value || Date.now(),
    date: quoteDateInput.value,
    clientName: clientNameInput.value,
    clientPhone: clientPhoneInput.value,
    siteLocation: siteLocationInput.value,
    discountPercent: discountPercentInput.value,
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
  let history = getQuoteHistory();

  // Check if exists, update or prepend
  const existingIdx = history.findIndex(h => String(h.id) === String(quote.id));
  if (existingIdx >= 0) {
    history[existingIdx] = quote;
  } else {
    history.unshift(quote);
  }

  if (history.length > 50) history = history.slice(0, 50);
  localStorage.setItem('quote_history', JSON.stringify(history));
  localStorage.setItem('last_draft_quote', JSON.stringify(quote));
}

function restoreQuote(q) {
  if (!q) return;
  quoteNumberInput.value = q.id || 'QT-101';
  quoteDateInput.value = q.date || '';
  clientNameInput.value = q.clientName || '';
  clientPhoneInput.value = q.clientPhone || '';
  siteLocationInput.value = q.siteLocation || '';
  discountPercentInput.value = q.discountPercent !== undefined ? q.discountPercent : (q.discount || '');
  quoteNotesInput.value = q.notes !== undefined ? q.notes : '';
  quoteTermsInput.value = q.terms !== undefined ? q.terms : DEFAULT_TERMS;

  itemsBody.innerHTML = '';
  if (q.items && q.items.length) {
    q.items.forEach(it => addItemRow(it.name, it.qty, it.rate, it.unit));
  } else {
    addItemRow('', '', '', 'sq.ft');
  }
}

function openQuoteInEditor(item) {
  restoreQuote(item);
  calculateTotals();
  showEditorScreen(item.id ? `Edit ${item.id}` : 'Edit Quotation');
}

function renderHomeQuotes() {
  const history = getQuoteHistory();
  const query = (searchQuotesInput?.value || '').trim().toLowerCase();

  const filtered = history.filter(item => {
    if (!query) return true;
    const hay = `${item.clientName || ''} ${item.clientPhone || ''} ${item.id || ''} ${item.siteLocation || ''}`.toLowerCase();
    return hay.includes(query);
  });

  homeQuoteCount.textContent = `${history.length} saved`;
  homeQuotesList.innerHTML = '';

  if (!history.length) {
    homeQuotesList.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" width="40" height="40" fill="currentColor"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>
        <h4>No previous quotations yet</h4>
        <p>Tap "Make New Quotation" above to create your first estimate.</p>
      </div>
    `;
    return;
  }

  if (!filtered.length) {
    homeQuotesList.innerHTML = `
      <div class="empty-state">
        <h4>No matching quotations</h4>
        <p>Try a different client name, phone number, or quote number.</p>
      </div>
    `;
    return;
  }

  filtered.forEach(item => {
    const { total, validCount } = computeQuoteSummary(item);
    const subInfo = [item.clientPhone ? `+91 ${item.clientPhone}` : '', item.siteLocation || ''].filter(Boolean).join(' • ');

    const card = document.createElement('div');
    card.className = 'quote-card';
    card.innerHTML = `
      <div class="quote-card-main">
        <div class="quote-card-left">
          <span class="quote-card-client">${escapeHtml((item.clientName || '').trim() || 'Untitled Client')}</span>
          <span class="quote-card-meta">${escapeHtml(String(item.id || 'QT'))} • ${escapeHtml(item.date || 'No date')}</span>
          ${subInfo ? `<span class="quote-card-sub">${escapeHtml(subInfo)}</span>` : ''}
        </div>
        <div class="quote-card-right">
          <div class="quote-card-total">₹ ${total.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
          <div class="quote-card-items-count">${validCount} ${validCount === 1 ? 'item' : 'items'}</div>
        </div>
      </div>
      <div class="quote-card-actions">
        <button type="button" class="btn-card-action btn-card-open">Edit</button>
        <button type="button" class="btn-card-action btn-card-pdf">PDF</button>
        <button type="button" class="btn-card-action btn-card-wa">WhatsApp</button>
        <button type="button" class="btn-card-action btn-card-del" title="Delete Quotation">Delete</button>
      </div>
    `;

    card.querySelector('.quote-card-main').addEventListener('click', () => {
      openQuoteInEditor(item);
    });

    card.querySelector('.btn-card-open').addEventListener('click', () => {
      openQuoteInEditor(item);
    });

    card.querySelector('.btn-card-pdf').addEventListener('click', () => {
      restoreQuote(item);
      calculateTotals();
      generatePDF();
    });

    card.querySelector('.btn-card-wa').addEventListener('click', () => {
      restoreQuote(item);
      calculateTotals();
      sendToWhatsApp();
    });

    card.querySelector('.btn-card-del').addEventListener('click', () => {
      if (confirm(`Delete quotation ${item.id} for "${item.clientName || 'Untitled'}"?`)) {
        const updated = getQuoteHistory().filter(h => String(h.id) !== String(item.id));
        localStorage.setItem('quote_history', JSON.stringify(updated));
        renderHomeQuotes();
        updateDraftBanner();
        showToast('Quotation deleted');
      }
    });

    homeQuotesList.appendChild(card);
  });
}

function renderHistory() {
  const history = getQuoteHistory();

  historyList.innerHTML = '';
  if (!history.length) {
    historyList.innerHTML = '<p style="text-align:center; color:#94a3b8; padding:20px;">No saved quotes yet.</p>';
    return;
  }

  history.forEach(item => {
    const { total } = computeQuoteSummary(item);

    const div = document.createElement('div');
    div.className = 'history-item';
    div.innerHTML = `
      <div class="hist-info">
        <span class="hist-client">${escapeHtml(item.clientName || 'Untitled')}</span>
        <span class="hist-meta">${escapeHtml(String(item.id))} • ${escapeHtml(item.date || '')}</span>
        <span class="hist-total">₹ ${total.toLocaleString('en-IN')}</span>
      </div>
      <div class="hist-actions">
        <button class="btn-hist-load" data-id="${escapeHtml(String(item.id))}">Load</button>
        <button class="btn-hist-del" data-id="${escapeHtml(String(item.id))}">Delete</button>
      </div>
    `;

    div.querySelector('.btn-hist-load').addEventListener('click', () => {
      restoreQuote(item);
      historyModal.classList.add('hidden');
      showToast(`Loaded ${item.id}`);
      calculateTotals();
    });

    div.querySelector('.btn-hist-del').addEventListener('click', () => {
      const filtered = getQuoteHistory().filter(h => String(h.id) !== String(item.id));
      localStorage.setItem('quote_history', JSON.stringify(filtered));
      renderHistory();
      renderHomeQuotes();
      showToast('Deleted from history');
    });

    historyList.appendChild(div);
  });
}

function setupEventListeners() {
  btnMakeNewQuote?.addEventListener('click', startNewQuotation);

  searchQuotesInput?.addEventListener('input', renderHomeQuotes);

  btnResumeDraft?.addEventListener('click', () => {
    const savedState = localStorage.getItem('last_draft_quote');
    if (savedState) {
      try {
        const draft = JSON.parse(savedState);
        openQuoteInEditor(draft);
        showToast('Resumed draft');
      } catch (e) {}
    }
  });

  btnDiscardDraft?.addEventListener('click', () => {
    localStorage.removeItem('last_draft_quote');
    updateDraftBanner();
    showToast('Draft discarded');
  });

  btnBackHome?.addEventListener('click', () => {
    const current = getCurrentQuoteObject();
    if (hasQuoteContent(current)) {
      saveToHistory();
    }
    showHomeScreen();
  });

  btnAddRow.addEventListener('click', () => {
    addItemRow('', '', '', 'sq.ft');
  });

  discountPercentInput.addEventListener('input', () => {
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
    if (confirm('Start a new quotation? Current quotation will be saved.')) {
      if (hasQuoteContent(getCurrentQuoteObject())) {
        saveToHistory();
      }
      startNewQuotation();
      showToast('New blank quotation created');
    }
  });

  btnCloseHistory?.addEventListener('click', () => {
    historyModal.classList.add('hidden');
  });

  btnEditProfile.addEventListener('click', () => {
    document.getElementById('profBusinessName').value = contractorProfile.name || '';
    document.getElementById('profPhone').value = contractorProfile.phone || '';
    if (document.getElementById('profEmail')) {
      document.getElementById('profEmail').value = contractorProfile.email || 'shree.interior.pvt@gmail.com';
    }
    document.getElementById('profAddress').value = contractorProfile.address || '';
    document.getElementById('profGst').value = contractorProfile.gst || '';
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
