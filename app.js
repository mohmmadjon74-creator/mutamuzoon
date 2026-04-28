// Data State
let orders = JSON.parse(localStorage.getItem('mutamayezon_orders')) || [];
let nextOrderId = orders.length > 0 ? Math.max(...orders.map(o => o.id)) + 1 : 1001;
let editingOrderId = null; // Track if we're currently editing an order

// DOM Elements
const orderForm = document.getElementById('orderForm');
const customerNameInput = document.getElementById('customerName');
const customerPhoneInput = document.getElementById('customerPhone');
const curtainsContainer = document.getElementById('curtainsContainer');
const addCurtainBtn = document.getElementById('addCurtainBtn');
const installDateInput = document.getElementById('installDate');
const totalPriceDisplay = document.getElementById('totalPrice');
const ordersTableBody = document.getElementById('ordersTableBody');
const searchInput = document.getElementById('searchInput');
const printLayout = document.getElementById('printLayout');
const paidAmountInput = document.getElementById('paidAmount');
const remainingAmountDisplay = document.getElementById('remainingAmount');
const remainingBox = document.getElementById('remainingBox');

// Set today's date as default
const today = new Date().toISOString().split('T')[0];
installDateInput.value = today;

// Event Listeners
addCurtainBtn.addEventListener('click', addCurtainRow);
curtainsContainer.addEventListener('input', calculateTotal);
curtainsContainer.addEventListener('click', function (e) {
    if (e.target.closest('.btn-remove-curtain')) {
        e.target.closest('.curtain-row').remove();
        calculateTotal();
    }
});
paidAmountInput.addEventListener('input', calculateRemaining);
orderForm.addEventListener('submit', handleAddOrder);
searchInput.addEventListener('input', renderOrders);
customerNameInput.addEventListener('input', renderCustomerHistory);
customerNameInput.addEventListener('blur', () => {
    // keep visible if there are results
});

// Initialize
renderOrders();
calculateTotal();
renderCustomerHistory();


// Functions
function renderCustomerHistory() {
    const name = customerNameInput.value.trim();
    const container = document.getElementById('customerHistoryPanel');
    if (!container) return;

    if (!name || name.length < 2) {
        container.style.display = 'none';
        container.innerHTML = '';
        return;
    }

    const matchingOrders = orders.filter(o =>
        o.customerName.toLowerCase().includes(name.toLowerCase())
    );

    if (matchingOrders.length === 0) {
        container.style.display = 'none';
        container.innerHTML = '';
        return;
    }

    const totalDebt = matchingOrders.reduce((sum, o) => sum + (o.remainingAmount || 0), 0);
    const totalOrders = matchingOrders.length;

    let html = `
        <div class="customer-history-header">
            <i class="fa-solid fa-clock-rotate-left"></i>
            <strong>سجل الزبون: "${name}"</strong>
            <span class="history-summary">${totalOrders} طلب سابق${totalDebt > 0 ? ` | ديون: <span style="color:#e63946;">${totalDebt.toLocaleString('ar-EG')} دينار</span>` : ' | لا ديون'}</span>
        </div>
        <div class="customer-history-list">
    `;

    matchingOrders.slice(0, 5).forEach(o => {
        const remaining = o.remainingAmount || 0;
        const date = new Date(o.installDate).toLocaleDateString('ar-EG');
        html += `
            <div class="history-item ${remaining > 0 ? 'has-debt' : 'no-debt'}">
                <div class="history-item-info">
                    <span class="history-order-num">#${o.id}</span>
                    <span class="history-date">${date}</span>
                    <span class="history-curtains">${(o.curtains || []).map(c => c.name).filter(Boolean).join('، ') || 'بدون تفاصيل'}</span>
                </div>
                <div class="history-item-amounts">
                    <span class="history-total">${o.totalPrice.toLocaleString('ar-EG')} دينار</span>
                    ${remaining > 0
                        ? `<span class="history-debt">متبقي: ${remaining.toLocaleString('ar-EG')} دينار</span>`
                        : `<span class="history-paid">مسدد بالكامل ✓</span>`
                    }
                </div>
            </div>
        `;
    });

    if (matchingOrders.length > 5) {
        html += `<div style="text-align:center; padding: 8px; font-size:13px; color:#777;">و ${matchingOrders.length - 5} طلبات أخرى...</div>`;
    }

    html += `</div>`;

    container.innerHTML = html;
    container.style.display = 'block';
}

function addCurtainRow() {
    const row = document.createElement('div');
    row.className = 'curtain-row';
    row.innerHTML = `
        <div class="curtain-row-content">
            <div class="form-row">
                <div class="form-group">
                    <label>تسمية الستارة</label>
                    <input type="text" class="curtain-name-input" required placeholder="مثال: صالة، غرفة نوم">
                </div>
                <div class="form-group">
                    <label>سعر الستارة</label>
                    <input type="number" class="curtain-price-input" min="0" step="0.01" required placeholder="السعر">
                </div>
            </div>
            <div class="curtain-input-row">
                <div class="form-group" style="flex: 2; margin-bottom: 0;">
                    <label>الإكسسوارات</label>
                    <input type="text" class="curtain-accessories-input" placeholder="تفاصيل (اختياري)">
                </div>
                <div class="form-group" style="flex: 1; margin-bottom: 0;">
                    <label>السعر (دينار)</label>
                    <input type="number" class="curtain-accessories-price-input" min="0" step="0.01" placeholder="0">
                </div>
            </div>
            <div class="curtain-input-row">
                <div class="form-group" style="flex: 2; margin-bottom: 0;">
                    <label>البنل</label>
                    <input type="text" class="curtain-panel-input" placeholder="تفاصيل (اختياري)">
                </div>
                <div class="form-group" style="flex: 1; margin-bottom: 0;">
                    <label>السعر (دينار)</label>
                    <input type="number" class="curtain-panel-price-input" min="0" step="0.01" placeholder="0">
                </div>
            </div>
            <div class="curtain-input-row" style="margin-bottom: 0;">
                <div class="form-group" style="flex: 2; margin-bottom: 0;">
                    <label>الملاحظات (تفاصيل غير مدرجة)</label>
                    <input type="text" class="curtain-notes-input" placeholder="أية ملاحظات خاصة بهذه الستارة...">
                </div>
                <div class="form-group" style="flex: 1; margin-bottom: 0;">
                    <label>السعر (دينار)</label>
                    <input type="number" class="curtain-notes-price-input" min="0" step="0.01" placeholder="0">
                </div>
            </div>
        </div>
        <button type="button" class="btn-remove-curtain" title="حذف الستارة"><i class="fa-solid fa-trash"></i></button>
    `;
    curtainsContainer.appendChild(row);
}

function calculateTotal() {
    let total = 0;
    const rows = document.querySelectorAll('.curtain-row');
    rows.forEach(row => {
        const cPrice = parseFloat(row.querySelector('.curtain-price-input')?.value) || 0;
        const aPrice = parseFloat(row.querySelector('.curtain-accessories-price-input')?.value) || 0;
        const pPrice = parseFloat(row.querySelector('.curtain-panel-price-input')?.value) || 0;
        const nPrice = parseFloat(row.querySelector('.curtain-notes-price-input')?.value) || 0;
        total += cPrice + aPrice + pPrice + nPrice;
    });

    // Animate total change
    totalPriceDisplay.classList.add('pulse');
    totalPriceDisplay.textContent = total.toLocaleString('ar-EG', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

    setTimeout(() => {
        totalPriceDisplay.classList.remove('pulse');
    }, 300);

    calculateRemaining(total);
    return total;
}

function calculateRemaining(totalPrice) {
    let total = typeof totalPrice === 'number' ? totalPrice : 0;
    if (typeof totalPrice !== 'number') {
        const rows = document.querySelectorAll('.curtain-row');
        rows.forEach(row => {
            const cPrice = parseFloat(row.querySelector('.curtain-price-input')?.value) || 0;
            const aPrice = parseFloat(row.querySelector('.curtain-accessories-price-input')?.value) || 0;
            const pPrice = parseFloat(row.querySelector('.curtain-panel-price-input')?.value) || 0;
            const nPrice = parseFloat(row.querySelector('.curtain-notes-price-input')?.value) || 0;
            total += cPrice + aPrice + pPrice + nPrice;
        });
    }
    const paid = parseFloat(paidAmountInput.value) || 0;
    const remaining = Math.max(0, total - paid); // Optionally disallow negative remaining

    remainingAmountDisplay.textContent = remaining.toLocaleString('ar-EG', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

    if (remaining > 0) {
        remainingBox.style.color = 'var(--danger-color)';
    } else {
        remainingBox.style.color = 'var(--success-color)';
    }
}

function handleAddOrder(e) {
    e.preventDefault();

    const curtains = [];
    const rows = document.querySelectorAll('.curtain-row');
    rows.forEach(row => {
        const name = row.querySelector('.curtain-name-input').value.trim();
        const price = parseFloat(row.querySelector('.curtain-price-input').value) || 0;
        const accessories = row.querySelector('.curtain-accessories-input').value.trim();
        const accessoriesPrice = parseFloat(row.querySelector('.curtain-accessories-price-input').value) || 0;
        const panel = row.querySelector('.curtain-panel-input').value.trim();
        const panelPrice = parseFloat(row.querySelector('.curtain-panel-price-input').value) || 0;
        const notes = row.querySelector('.curtain-notes-input').value.trim();
        const notesPrice = parseFloat(row.querySelector('.curtain-notes-price-input').value) || 0;
        
        if (name || price > 0 || accessoriesPrice > 0 || panelPrice > 0 || notesPrice > 0) {
            curtains.push({ name, price, accessories, accessoriesPrice, panel, panelPrice, notes, notesPrice });
        }
    });

    const total = calculateTotal();
    const paid = parseFloat(paidAmountInput.value) || 0;
    const remaining = total - paid;

    const newOrder = {
        id: editingOrderId ? editingOrderId : nextOrderId++,
        customerName: customerNameInput.value.trim(),
        customerPhone: customerPhoneInput.value.trim(),
        curtains: curtains,
        totalPrice: total,
        paidAmount: paid,
        remainingAmount: remaining,
        installDate: installDateInput.value,
        createdAt: editingOrderId ? orders.find(o => o.id === editingOrderId).createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    if (editingOrderId) {
        // Replace existing
        const index = orders.findIndex(o => o.id === editingOrderId);
        if (index !== -1) {
            if (orders[index].debtPayments) {
                newOrder.debtPayments = orders[index].debtPayments;
            }
            orders[index] = newOrder;
        }
        editingOrderId = null;
    } else {
        orders.unshift(newOrder); // Add to beginning of array
    }

    saveOrders();
    renderOrders();

    // Reset form but keep date
    const prevDate = installDateInput.value;
    orderForm.reset();
    paidAmountInput.value = 0;
    curtainsContainer.innerHTML = '';
    addCurtainRow();
    installDateInput.value = prevDate;
    calculateTotal();

    // Update form button back to Add mode
    const submitBtn = orderForm.querySelector('button[type="submit"]');
    submitBtn.innerHTML = '<i class="fa-solid fa-save"></i> حفظ الطلب';
    submitBtn.classList.remove('btn-warning');
    submitBtn.classList.add('btn-primary');
    editingOrderId = null;

    // Focus back on customer name for ease of rapid entry
    customerNameInput.focus();
}

function editOrder(id) {
    const order = orders.find(o => o.id === id);
    if (!order) return;

    editingOrderId = id;

    // Populate simple fields
    customerNameInput.value = order.customerName;
    customerPhoneInput.value = order.customerPhone || '';
    installDateInput.value = order.installDate;
    paidAmountInput.value = order.paidAmount !== undefined ? order.paidAmount : order.totalPrice;

    // Populate curtains
    curtainsContainer.innerHTML = '';
    if (order.curtains && order.curtains.length > 0) {
        order.curtains.forEach(curtain => {
            const row = document.createElement('div');
            row.className = 'curtain-row';
            row.innerHTML = `
                <div class="curtain-row-content">
                    <div class="form-row">
                        <div class="form-group">
                            <label>تسمية الستارة</label>
                            <input type="text" class="curtain-name-input" required placeholder="مثال: صالة، غرفة نوم" value="${curtain.name}">
                        </div>
                        <div class="form-group">
                            <label>سعر الستارة</label>
                            <input type="number" class="curtain-price-input" min="0" step="0.01" required placeholder="السعر" value="${curtain.price}">
                        </div>
                    </div>
                    <div class="curtain-input-row">
                        <div class="form-group" style="flex: 2; margin-bottom: 0;">
                            <label>الإكسسوارات</label>
                            <input type="text" class="curtain-accessories-input" placeholder="تفاصيل (اختياري)" value="${curtain.accessories || ''}">
                        </div>
                        <div class="form-group" style="flex: 1; margin-bottom: 0;">
                            <label>السعر (دينار)</label>
                            <input type="number" class="curtain-accessories-price-input" min="0" step="0.01" placeholder="0" value="${curtain.accessoriesPrice || ''}">
                        </div>
                    </div>
                    <div class="curtain-input-row">
                        <div class="form-group" style="flex: 2; margin-bottom: 0;">
                            <label>البنل</label>
                            <input type="text" class="curtain-panel-input" placeholder="تفاصيل (اختياري)" value="${curtain.panel || ''}">
                        </div>
                        <div class="form-group" style="flex: 1; margin-bottom: 0;">
                            <label>السعر (دينار)</label>
                            <input type="number" class="curtain-panel-price-input" min="0" step="0.01" placeholder="0" value="${curtain.panelPrice || ''}">
                        </div>
                    </div>
                    <div class="curtain-input-row" style="margin-bottom: 0;">
                        <div class="form-group" style="flex: 2; margin-bottom: 0;">
                            <label>الملاحظات (تفاصيل غير مدرجة)</label>
                            <input type="text" class="curtain-notes-input" placeholder="أية ملاحظات خاصة بهذه الستارة..." value="${curtain.notes || ''}">
                        </div>
                        <div class="form-group" style="flex: 1; margin-bottom: 0;">
                            <label>السعر (دينار)</label>
                            <input type="number" class="curtain-notes-price-input" min="0" step="0.01" placeholder="0" value="${curtain.notesPrice || ''}">
                        </div>
                    </div>
                </div>
                <button type="button" class="btn-remove-curtain" title="حذف الستارة"><i class="fa-solid fa-trash"></i></button>
            `;
            curtainsContainer.appendChild(row);
        });
    } else {
        addCurtainRow(); // add an empty one if there were none
    }

    calculateTotal();

    // Change form button to indicate edit mode
    const submitBtn = orderForm.querySelector('button[type="submit"]');
    submitBtn.innerHTML = '<i class="fa-solid fa-edit"></i> تعديل الطلب';
    submitBtn.classList.remove('btn-primary');
    submitBtn.classList.add('btn-warning');

    // Scroll smoothly to form
    orderForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function deleteOrder(id) {
    if (confirm('هل أنت متأكد من حذف هذا الطلب؟')) {
        orders = orders.filter(order => order.id !== id);
        saveOrders();
        renderOrders();
    }
}

// Ensure function is exposed globally
window.deleteOrder = deleteOrder;
window.printInvoice = printInvoice;
window.saveInvoiceImage = saveInvoiceImage;
window.saveMobileImage = saveMobileImage;
window.editOrder = editOrder;

function saveOrders() {
    localStorage.setItem('mutamayezon_orders', JSON.stringify(orders));
}

function renderOrders() {
    const searchTerm = searchInput.value.toLowerCase().trim();

    let filteredOrders = orders;
    if (searchTerm) {
        filteredOrders = orders.filter(order =>
            order.customerName.toLowerCase().includes(searchTerm) ||
            order.id.toString().includes(searchTerm) ||
            (order.customerPhone && order.customerPhone.includes(searchTerm))
        );
    }

    ordersTableBody.innerHTML = '';

    if (filteredOrders.length === 0) {
        ordersTableBody.innerHTML = `
            <tr>
                <td colspan="9" class="empty-state">
                    <i class="fa-solid fa-box-open"></i>
                    <p>لا توجد طلبات لعرضها</p>
                </td>
            </tr>
        `;
        return;
    }

    filteredOrders.forEach(order => {
        const tr = document.createElement('tr');

        // Format date cleanly
        const dateObj = new Date(order.installDate);
        const formattedDate = dateObj.toLocaleDateString('ar-EG');

        const curtainsSummary = order.curtains ? order.curtains.map(c => c.name).join('، ') : 'بدون تفاصيل';
        const curtainsCount = order.curtains ? order.curtains.length : 0;

        const paid = order.paidAmount !== undefined ? order.paidAmount : order.totalPrice;
        const remaining = order.remainingAmount !== undefined ? order.remainingAmount : 0;
        const remainingStyle = remaining > 0 ? 'color: var(--danger-color); font-weight: bold;' : 'color: var(--success-color); font-weight: bold;';

        tr.innerHTML = `
            <td>#${order.id}</td>
            <td><strong>${order.customerName}</strong><br><span style="font-size:12px; color:#666;">${order.customerPhone || ''}</span></td>
            <td><div style="font-size:13px; color:#555;">${curtainsSummary}</div><div style="font-size:12px; font-weight:bold;">(${curtainsCount} ستائر)</div></td>
            <td style="color: var(--primary-color); font-weight: bold;">${order.totalPrice.toLocaleString('ar-EG')}</td>
            <td style="color: var(--success-color); font-weight: bold;">${paid.toLocaleString('ar-EG')}</td>
            <td style="${remainingStyle}">${remaining.toLocaleString('ar-EG')}</td>
            <td>${formattedDate}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-print" onclick="window.printInvoice(${order.id})" title="طباعة الفاتورة">
                        <i class="fa-solid fa-print"></i>
                    </button>
                    <button class="btn btn-image" onclick="window.saveInvoiceImage(${order.id})" title="حفظ כصورة لـ A4">
                        <i class="fa-solid fa-image"></i>
                    </button>
                    <button class="btn btn-whatsapp" onclick="window.saveMobileImage(${order.id})" title="تصدير كصورة للزبون (واتساب)">
                        <i class="fa-brands fa-whatsapp"></i>
                    </button>
                    ${remaining > 0 ? `<button class="btn btn-success-sm" onclick="window.openPayDebtModal(${order.id})" title="تسديد الدين" style="background-color: #10b981; color: white; padding: 6px 12px; font-size: 14px; border-radius: 6px; border: none; cursor: pointer;">
                        <i class="fa-solid fa-hand-holding-dollar"></i>
                    </button>` : ''}
                    <button class="btn btn-warning-sm" onclick="window.editOrder(${order.id})" title="تعديل الطلب" style="background-color: #f59e0b; color: white; padding: 6px 12px; font-size: 14px; border-radius: 6px; border: none; cursor: pointer;">
                        <i class="fa-solid fa-edit"></i>
                    </button>
                    <button class="btn btn-delete" onclick="window.deleteOrder(${order.id})" title="حذف الطلب">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </td>
        `;

        ordersTableBody.appendChild(tr);
    });
}

function generateInvoiceHTML(order) {
    const dateObj = new Date(order.installDate);
    const formattedDate = dateObj.toLocaleDateString('ar-EG');
    const todayFormatted = new Date().toLocaleDateString('ar-EG');

    const paid = order.paidAmount !== undefined ? order.paidAmount : order.totalPrice;
    const remaining = order.remainingAmount !== undefined ? order.remainingAmount : 0;

    return `
        <div class="invoice" id="invoiceCaptureTarget">
            <div class="invoice-header">
                <img src="logo.png" alt="المتميزون" class="print-logo" onerror="this.outerHTML='<i class=\\'fa-solid fa-crown\\'></i>'">
                <h1>المتميزون</h1>
                <p>للستائر</p>
            </div>
            
            <div class="invoice-details">
                <div class="invoice-column">
                    <div class="detail-item">
                        <strong>رقم الطلب:</strong> #${order.id}
                    </div>
                    <div class="detail-item">
                        <strong>اسم الزبون:</strong> ${order.customerName}
                    </div>
                    <div class="detail-item">
                        <strong>رقم الزبون:</strong> ${order.customerPhone || 'لا يوجد'}
                    </div>
                </div>
                <div class="invoice-column">
                    <div class="detail-item">
                        <strong>تاريخ التثبيت:</strong> ${formattedDate}
                    </div>
                    <div class="detail-item">
                        <strong>تاريخ الإصدار:</strong> ${todayFormatted}
                    </div>
                </div>
            </div>

            <div class="invoice-table-wrapper">
                <table class="invoice-table">
                    <thead>
                        <tr>
                            <th style="width: 75%;">تفاصيل الغرفة / الستارة</th>
                            <th style="width: 25%;">السعر الكلي</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${(order.curtains || []).map(c => {
                            const cP = parseFloat(c.price) || 0;
                            const aP = parseFloat(c.accessoriesPrice) || 0;
                            const pP = parseFloat(c.panelPrice) || 0;
                            const nP = parseFloat(c.notesPrice) || 0;
                            const rTotal = cP + aP + pP + nP;
                            
                            return `
                            <tr>
                                <td style="text-align: right;">
                                    <strong>${c.name || 'بدون تسمية'}</strong> <span style="font-size:10pt;">(سعر الستارة: ${cP.toLocaleString('ar-EG')})</span>
                                    ${c.accessories ? `<br><span style="font-size:10pt; color: #555;">الإكسسوارات (- ${c.accessories} -): ${aP > 0 ? aP.toLocaleString('ar-EG') + ' دينار' : 'بدون أجور'}</span>` : (aP > 0 ? `<br><span style="font-size:10pt; color: #555;">الإكسسوارات: ${aP.toLocaleString('ar-EG')} دينار</span>` : '')}
                                    ${c.panel ? `<br><span style="font-size:10pt; color: #555;">البنل (- ${c.panel} -): ${pP > 0 ? pP.toLocaleString('ar-EG') + ' دينار' : 'بدون أجور'}</span>` : (pP > 0 ? `<br><span style="font-size:10pt; color: #555;">البنل: ${pP.toLocaleString('ar-EG')} دينار</span>` : '')}
                                    ${c.notes ? `<br><span style="font-size:10pt; color: #555;">ملاحظات (- ${c.notes} -): ${nP > 0 ? nP.toLocaleString('ar-EG') + ' دينار' : 'بدون أجور'}</span>` : (nP > 0 ? `<br><span style="font-size:10pt; color: #555;">ملاحظات: ${nP.toLocaleString('ar-EG')} دينار</span>` : '')}
                                </td>
                                <td style="vertical-align: middle; font-weight: bold; font-size:13pt;">${rTotal.toLocaleString('ar-EG')}</td>
                            </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>

            ${order.debtPayments && order.debtPayments.length > 0 ? `
            <div style="margin-top: 15px; margin-bottom: 15px;">
                <strong style="color: var(--primary-color);">سجل تسديد الديون:</strong>
                <table class="invoice-table" style="margin-top: 5px; font-size: 14px;">
                    <thead>
                        <tr>
                            <th>التاريخ</th>
                            <th>المبلغ المسدد</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${order.debtPayments.map(p => `
                            <tr>
                                <td>${new Date(p.date).toLocaleDateString('ar-EG')}</td>
                                <td style="color: var(--success-color); font-weight: bold;">${p.amount.toLocaleString('ar-EG')} دينار</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            ` : ''}

            <div class="invoice-totals-wrapper" style="margin-top: 10px; display: flex; flex-direction: column; gap: 8px;">
                <div class="invoice-total">
                    الإجمالي الكلي: ${order.totalPrice.toLocaleString('ar-EG')} دينار
                </div>
                <div class="invoice-total" style="background-color: #f0fdf4; color: #166534;">
                    الواصل (الدفعة): ${paid.toLocaleString('ar-EG')} دينار
                </div>
                <div class="invoice-total" style="background-color: ${remaining > 0 ? '#fef2f2' : '#f5f5f5'}; color: ${remaining > 0 ? '#991b1b' : '#0f4c81'};">
                    الباقي (الديون): ${remaining.toLocaleString('ar-EG')} دينار
                </div>
            </div>

            <div class="invoice-footer">
                <p>للتواصل والاستفسار (علي -07726790624)</p>
                <p>(هارون-07748150335)</p>
            </div>
        </div>
    `;
}

function generateMobileReceiptHTML(order) {
    const dateObj = new Date(order.installDate);
    const formattedDate = dateObj.toLocaleDateString('ar-EG');
    const todayFormatted = new Date().toLocaleDateString('ar-EG');

    const paid = order.paidAmount !== undefined ? order.paidAmount : order.totalPrice;
    const remaining = order.remainingAmount !== undefined ? order.remainingAmount : 0;

    let html = `
        <div class="mobile-receipt" id="mobileCaptureTarget">
            <div class="mobile-receipt-header">
                <img src="logo.png" alt="المتميزون" onerror="this.outerHTML='<i class=\\'fa-solid fa-crown\\' style=\\'font-size: 40px; color: #d4a373;\\'></i>'">
                <h2>المتميزون للستائر</h2>
                <p>طلب رقم #${order.id}</p>
            </div>
            
            <div class="mobile-info-card">
                <div class="mobile-info-row">
                    <span>التاريخ:</span>
                    <strong>${formattedDate}</strong>
                </div>
                <div class="mobile-info-row">
                    <span>اسم العميل:</span>
                    <strong>${order.customerName}</strong>
                </div>
                ${order.customerPhone ? `
                <div class="mobile-info-row">
                    <span>الرقم:</span>
                    <strong>${order.customerPhone}</strong>
                </div>
                ` : ''}
            </div>

            <div class="mobile-curtains-list">
    `;

    (order.curtains || []).forEach(c => {
        const cP = parseFloat(c.price) || 0;
        const aP = parseFloat(c.accessoriesPrice) || 0;
        const pP = parseFloat(c.panelPrice) || 0;
        const nP = parseFloat(c.notesPrice) || 0;
        const rTotal = cP + aP + pP + nP;

        html += `
            <div class="mobile-curtain-item">
                <div class="mobile-curtain-title">
                    <span>${c.name || 'بدون تسمية'}</span>
                    <span>${rTotal.toLocaleString('ar-EG')} د.ع</span>
                </div>
                <div class="mobile-curtain-detail">
                    <span>سعر الستارة الأساسي</span>
                    <span>${cP.toLocaleString('ar-EG')} د.ع</span>
                </div>
                ${c.accessories || aP > 0 ? `
                <div class="mobile-curtain-detail">
                    <span style="font-size: 12px;">الإكسسوارات (- ${c.accessories || ''} -)</span>
                    <span>${aP > 0 ? aP.toLocaleString('ar-EG') + ' د.ع' : 'مجاني'}</span>
                </div>` : ''}
                ${c.panel || pP > 0 ? `
                <div class="mobile-curtain-detail">
                    <span style="font-size: 12px;">البنل (- ${c.panel || ''} -)</span>
                    <span>${pP > 0 ? pP.toLocaleString('ar-EG') + ' د.ع' : 'مجاني'}</span>
                </div>` : ''}
                ${c.notes || nP > 0 ? `
                <div class="mobile-curtain-detail" style="color: #0f4c81; font-weight: bold; margin-top: 5px;">
                    <span style="font-size: 12px;">ملاحظة (${c.notes || ''})</span>
                    <span>${nP > 0 ? nP.toLocaleString('ar-EG') + ' د.ع' : 'مجاني'}</span>
                </div>` : ''}
            </div>
        `;
    });

    html += `
            </div>
            
            <div class="mobile-totals">
                <div class="mobile-total-row">
                    <span>الإجمالي الكلي:</span>
                    <span>${order.totalPrice.toLocaleString('ar-EG')} د.ع</span>
                </div>
                <div class="mobile-total-row">
                    <span>الواصل (المدفوع):</span>
                    <span>${paid.toLocaleString('ar-EG')} د.ع</span>
                </div>
                <div class="mobile-total-row discount">
                    <span>الباقي (المطلوب):</span>
                    <span>${remaining.toLocaleString('ar-EG')} د.ع</span>
                </div>
            </div>

            <div class="mobile-footer">
                <p style="font-weight: 800; font-size: 15px; color: #0f172a; margin-bottom: 5px;">شكراً لثقتكم بنا في المتميزون</p>
                <p>للتواصل: 07726790624 - 07748150335</p>
            </div>
        </div>
    `;

    return html;
}

function printInvoice(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    printLayout.innerHTML = generateInvoiceHTML(order);
    window.print();
}

function saveInvoiceImage(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    printLayout.innerHTML = generateInvoiceHTML(order);
    printLayout.style.display = 'block';
    printLayout.style.position = 'absolute';
    printLayout.style.top = '-9999px';

    const target = document.getElementById('invoiceCaptureTarget');

    html2canvas(target, { scale: 2 }).then(canvas => {
        const link = document.createElement('a');
        link.download = \`وصل_المتميزون_\${order.customerName}_\${order.id}.png\`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        
        // Cleanup
        printLayout.style.display = 'none';
        printLayout.style.position = '';
        printLayout.style.top = '';
        printLayout.innerHTML = '';
    }).catch(err => {
        console.error("Error generating image: ", err);
        alert("حدث خطأ أثناء حفظ الصورة.");
    });
}

function saveMobileImage(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    printLayout.innerHTML = generateMobileReceiptHTML(order);
    printLayout.style.display = 'block';
    printLayout.style.position = 'absolute';
    printLayout.style.top = '-9999px';

    const target = document.getElementById('mobileCaptureTarget');

    html2canvas(target, { scale: 3 }).then(canvas => {
        const link = document.createElement('a');
        link.download = `فاتورة_العميل_${order.customerName}_${order.id}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        
        // Cleanup
        printLayout.style.display = 'none';
        printLayout.style.position = '';
        printLayout.style.top = '';
        printLayout.innerHTML = '';
    }).catch(err => {
        console.error("Error generating mobile image: ", err);
        alert("حدث خطأ أثناء إعداد صورة الهاتف.");
    });
}

// Pay Debt Modal Logic
function openPayDebtModal(orderId) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    document.getElementById('payDebtOrderId').value = order.id;
    document.getElementById('payDebtCustomerName').textContent = \`الزبون: \${order.customerName}\`;
    
    const remaining = order.remainingAmount !== undefined ? order.remainingAmount : 0;
    document.getElementById('payDebtRemainingLabel').textContent = \`الديون المتبقية: \${remaining.toLocaleString('ar-EG')} دينار\`;
    
    document.getElementById('payDebtDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('payDebtAmount').value = '';
    document.getElementById('payDebtAmount').max = remaining;

    document.getElementById('payDebtModal').style.display = 'flex';
}

function closePayDebtModal() {
    document.getElementById('payDebtModal').style.display = 'none';
}

function submitDebtPayment() {
    const orderId = parseInt(document.getElementById('payDebtOrderId').value);
    const amount = parseFloat(document.getElementById('payDebtAmount').value);
    const date = document.getElementById('payDebtDate').value;

    if (!amount || amount <= 0) {
        alert('الرجاء إدخال مبلغ صحيح للتسديد.');
        return;
    }

    const orderIndex = orders.findIndex(o => o.id === orderId);
    if (orderIndex === -1) return;

    const order = orders[orderIndex];
    const remaining = order.remainingAmount !== undefined ? order.remainingAmount : 0;

    if (amount > remaining) {
        alert('المبلغ المسدد أكبر من الديون المتبقية!');
        return;
    }

    if (!order.debtPayments) {
        order.debtPayments = [];
    }
    order.debtPayments.push({ amount, date });

    order.paidAmount = (order.paidAmount !== undefined ? order.paidAmount : order.totalPrice) + amount;
    order.remainingAmount = remaining - amount;

    saveOrders();
    renderOrders();
    closePayDebtModal();
}

window.openPayDebtModal = openPayDebtModal;
window.closePayDebtModal = closePayDebtModal;
window.submitDebtPayment = submitDebtPayment;

// Debts Modal Logic
function openDebtsModal() {
    const select = document.getElementById('debtCustomerSelect');
    select.innerHTML = '<option value="">الكل (جميع الزبائن)</option>';

    // Get unique customers
    const customers = [...new Set(orders.map(o => o.customerName))];
    customers.forEach(name => {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        select.appendChild(option);
    });

    const now = new Date();
    document.getElementById('debtYear').value = now.getFullYear();
    document.getElementById('debtMonth').value = now.getMonth() + 1;

    document.getElementById('debtsModal').style.display = 'flex';
}

function closeDebtsModal() {
    document.getElementById('debtsModal').style.display = 'none';
}

function generateDebtsReport() {
    const customer = document.getElementById('debtCustomerSelect').value;
    const year = document.getElementById('debtYear').value;
    const month = document.getElementById('debtMonth').value;

    let filteredOrders = orders.filter(o => {
        const remaining = o.remainingAmount !== undefined ? o.remainingAmount : 0;
        return remaining > 0;
    });

    if (customer) {
        filteredOrders = filteredOrders.filter(o => o.customerName === customer);
    }
    if (year) {
        filteredOrders = filteredOrders.filter(o => new Date(o.installDate).getFullYear() == year);
    }
    if (month) {
        filteredOrders = filteredOrders.filter(o => new Date(o.installDate).getMonth() + 1 == month);
    }

    const customerDebts = {};
    filteredOrders.forEach(o => {
        if (!customerDebts[o.customerName]) {
            customerDebts[o.customerName] = 0;
        }
        customerDebts[o.customerName] += (o.remainingAmount !== undefined ? o.remainingAmount : 0);
    });

    let totalDebts = 0;
    let titleParts = [];
    if (customer) titleParts.push(\`للزبون: \${customer}\`);
    if (year) titleParts.push(\`سنة: \${year}\`);
    if (month) titleParts.push(\`شهر: \${month}\`);

    let reportTitle = titleParts.length > 0 ? titleParts.join(' | ') : 'قائمة الديون الشاملة';

    let html = \`
        <div class="invoice">
            <div class="invoice-header">
                <img src="logo.png" alt="المتميزون" class="print-logo" onerror="this.outerHTML='<i class=\\'fa-solid fa-crown\\'></i>'">
                <h1>المتميزون</h1>
                <p>تقرير ديون الزبائن</p>
                <p style="font-size: 14pt; margin-top: 15px; color: #0f4c81; font-weight: bold;">\${reportTitle}</p>
            </div>
            
            <div class="invoice-table-wrapper">
                <table class="invoice-table">
                    <thead>
                        <tr>
                            <th>اسم الزبون</th>
                            <th>قيمة الدين</th>
                        </tr>
                    </thead>
                    <tbody>
    \`;

    for (const [name, debt] of Object.entries(customerDebts)) {
        if (debt > 0) {
            html += \`
                <tr>
                    <td><strong>\${name}</strong></td>
                    <td style="font-weight: bold; font-size: 14pt;">\${debt.toLocaleString('ar-EG')} دينار</td>
                </tr>
            \`;
            totalDebts += debt;
        }
    }

    if (Object.keys(customerDebts).length === 0) {
        html += \`<tr><td colspan="2" style="padding: 20px; font-weight: bold;">لا توجد ديون مطابقة للبحث</td></tr>\`;
    }

    html += \`
                    </tbody>
                </table>
            </div>
            <div class="invoice-totals-wrapper" style="margin-top: 30px; display: flex; justify-content: center;">
                <div class="invoice-total" style="text-align: center; border: 2px solid #0f4c81; padding: 10px 20px; width: fit-content; margin: 0 auto; background: #fff !important; font-size: 16pt !important;">
                    إجمالي الديون: \${totalDebts.toLocaleString('ar-EG')} دينار
                </div>
            </div>
        </div>
    \`;

    printLayout.innerHTML = html;
    closeDebtsModal();
    window.print();
}

window.openDebtsModal = openDebtsModal;
window.closeDebtsModal = closeDebtsModal;
window.generateDebtsReport = generateDebtsReport;

// Records (Log) Modal Logic
function openRecordsModal() {
    const now = new Date();
    document.getElementById('recordYear').value = now.getFullYear();
    document.getElementById('recordMonth').value = now.getMonth() + 1;
    document.getElementById('recordsModal').style.display = 'flex';
}

function closeRecordsModal() {
    document.getElementById('recordsModal').style.display = 'none';
}

function generateRecordsReport() {
    const year = document.getElementById('recordYear').value;
    const month = document.getElementById('recordMonth').value;

    let filteredOrders = [...orders];

    if (year) {
        filteredOrders = filteredOrders.filter(o => new Date(o.installDate).getFullYear() == year);
    }
    if (month) {
        filteredOrders = filteredOrders.filter(o => new Date(o.installDate).getMonth() + 1 == month);
    }

    let titleParts = [];
    if (year) titleParts.push(\`سنة: \${year}\`);
    if (month) titleParts.push(\`شهر: \${month}\`);
    let reportTitle = titleParts.length > 0 ? titleParts.join(' | ') : 'السجل الشامل';

    let totalSum = 0;
    let paidSum = 0;
    let remainingSum = 0;

    let html = \`
        <div class="invoice">
            <div class="invoice-header">
                <img src="logo.png" alt="المتميزون" class="print-logo" onerror="this.outerHTML='<i class=\\'fa-solid fa-crown\\'></i>'">
                <h1>المتميزون</h1>
                <p>سجل الطلبات والمبيعات</p>
                <p style="font-size: 14pt; margin-top: 15px; color: #0f4c81; font-weight: bold;">\${reportTitle}</p>
            </div>
            
            <div class="invoice-table-wrapper" style="margin-bottom: 20px;">
                <table class="invoice-table" style="font-size: 11pt;">
                    <thead>
                        <tr>
                            <th>الاسم</th>
                            <th>المجموع</th>
                            <th>الديون</th>
                        </tr>
                    </thead>
                    <tbody>
    \`;

    if (filteredOrders.length === 0) {
        html += \`<tr><td colspan="3" style="padding: 20px; font-weight: bold;">لا توجد طلبات مطابقة للبحث</td></tr>\`;
    } else {
        filteredOrders.sort((a, b) => new Date(a.installDate) - new Date(b.installDate));

        filteredOrders.forEach(o => {
            const paid = o.paidAmount !== undefined ? o.paidAmount : o.totalPrice;
            const remaining = o.remainingAmount !== undefined ? o.remainingAmount : 0;

            totalSum += o.totalPrice;
            paidSum += paid;
            remainingSum += remaining;

            html += \`
                <tr>
                    <td style="font-weight: bold;">\${o.customerName}</td>
                    <td>\${o.totalPrice.toLocaleString('ar-EG')}</td>
                    <td>\${remaining.toLocaleString('ar-EG')}</td>
                </tr>
            \`;
        });
    }

    html += \`
                    </tbody>
                </table>
            </div>
            
            <div class="invoice-totals-wrapper" style="margin-top: 40px; display: flex; flex-direction: column; gap: 15px; align-items: center;">
                <div style="font-size: 18pt; font-weight: 900; color: #0f4c81; border-bottom: 2px solid #0f4c81; padding-bottom: 10px; margin-bottom: 10px;">إحصائيات السجل</div>
                
                <table style="width: 80%; border-collapse: collapse; font-size: 14pt;">
                    <tr>
                        <td style="border: 1px solid #ddd; padding: 12px; font-weight: bold; background: #f5f5f5; color: #0f4c81;">الإجمالي الكلي</td>
                        <td style="border: 1px solid #ddd; padding: 12px; font-weight: bold; color: #0f4c81;">\${totalSum.toLocaleString('ar-EG')} دينار</td>
                    </tr>
                    <tr>
                        <td style="border: 1px solid #ddd; padding: 12px; font-weight: bold; background: #fef2f2; color: #991b1b;">مجموع الديون (الباقي)</td>
                        <td style="border: 1px solid #ddd; padding: 12px; font-weight: bold; color: #991b1b;">\${remainingSum.toLocaleString('ar-EG')} دينار</td>
                    </tr>
                </table>
            </div>
            
            <div class="invoice-footer">
                <p>تاريخ طباعة السجل: \${new Date().toLocaleDateString('ar-EG')} - الوقت: \${new Date().toLocaleTimeString('ar-EG')}</p>
            </div>
        </div>
    \`;

    printLayout.innerHTML = html;
    closeRecordsModal();
    window.print();
}

window.openRecordsModal = openRecordsModal;
window.closeRecordsModal = closeRecordsModal;
window.generateRecordsReport = generateRecordsReport;
