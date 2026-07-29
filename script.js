// ===== بيانات الدخول =====
const VALID_USERNAME = 'HAZEM';
const VALID_PASSWORD = '123456';

// ===== عناصر الدخول =====
const loginOverlay = document.getElementById('loginOverlay');
const appLayout = document.getElementById('appLayout');
const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const loginMsg = document.getElementById('loginMsg');

// ===== المشروبات الافتراضية =====
const defaultDrinks = [
    { id: 1, name: 'شاي', emoji: '☕', price: 10 },
    { id: 2, name: 'كولا', emoji: '🥤', price: 15 },
    { id: 3, name: 'قهوة', emoji: '🍵', price: 20 }
];

// ===== حالة التطبيق (تُحمّل من localStorage) =====
let drinks = [];       // قائمة المشروبات العامة
let tables = [];       // قائمة الطاولات
let nextDrinkId = 4;
let nextTableId = 1;

// ===== دوال الحفظ والتحميل =====
function saveState() {
    const state = {
        drinks: drinks,
        tables: tables,
        nextDrinkId: nextDrinkId,
        nextTableId: nextTableId
    };
    localStorage.setItem('appState', JSON.stringify(state));
}

function loadState() {
    const saved = localStorage.getItem('appState');
    if (saved) {
        try {
            const state = JSON.parse(saved);
            drinks = state.drinks || [];
            tables = state.tables || [];
            nextDrinkId = state.nextDrinkId || 4;
            nextTableId = state.nextTableId || 1;
            // التأكد من أن كل طاولة تحتوي على orders
            tables.forEach(t => {
                if (!t.orders) t.orders = [];
            });
            return true;
        } catch (e) {}
    }
    return false;
}

function initState() {
    if (!loadState()) {
        drinks = JSON.parse(JSON.stringify(defaultDrinks));
        tables = [];
        nextDrinkId = 4;
        nextTableId = 1;
        saveState();
    }
}

// ===== عناصر القائمة الجانبية =====
const drinksContainer = document.getElementById('drinksContainer');
const addDrinkBtn = document.getElementById('addDrinkBtn');
const deleteAllDrinksBtn = document.getElementById('deleteAllDrinksBtn');
const addDrinkModal = document.getElementById('addDrinkModal');
const addDrinkModalClose = document.getElementById('addDrinkModalClose');
const newDrinkName = document.getElementById('newDrinkName');
const newDrinkEmoji = document.getElementById('newDrinkEmoji');
const newDrinkPrice = document.getElementById('newDrinkPrice');
const confirmAddDrink = document.getElementById('confirmAddDrink');

// ===== عناصر المحتوى الرئيسي =====
const tablesGrid = document.getElementById('tablesGrid');
const addTableBtn = document.getElementById('addTableBtn');
const tableCounter = document.getElementById('tableCounter');

// ===== عناصر الفاتورة =====
const invoiceModal = document.getElementById('invoiceModal');
const invoiceClose = document.getElementById('invoiceClose');
const invoiceBody = document.getElementById('invoiceBody');
const invoiceTotal = document.getElementById('invoiceTotal');
const closeInvoice = document.getElementById('closeInvoice');

// ===== دوال مساعدة =====
function generateId() {
    return Date.now() + Math.floor(Math.random() * 1000);
}
function calculateTotalForTable(table) {
    return table.orders.reduce((acc, o) => acc + (o.price * o.quantity), 0);
}

// ===== عرض القائمة الجانبية =====
function renderSidebar() {
    drinksContainer.innerHTML = '';
    drinks.forEach(d => {
        const div = document.createElement('div');
        div.className = 'drink-item';
        div.innerHTML = `
            <span class="emoji">${d.emoji}</span>
            <span class="name">${d.name}</span>
            <span class="price">${d.price} ج</span>
            <button class="delete-drink-btn" data-drink-id="${d.id}">✕</button>
        `;
        drinksContainer.appendChild(div);
    });

    // حذف مشروب فردي
    document.querySelectorAll('.delete-drink-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.drinkId);
            if (confirm('حذف هذا المشروب من النظام؟')) {
                drinks = drinks.filter(d => d.id !== id);
                // حذف من جميع الطاولات
                tables.forEach(t => {
                    t.orders = t.orders.filter(o => o.drinkId !== id);
                });
                renderSidebar();
                renderTables();
                saveState();
            }
        });
    });
}

// ===== حذف جميع المشروبات =====
deleteAllDrinksBtn.addEventListener('click', () => {
    if (confirm('حذف جميع المشروبات؟')) {
        drinks = [];
        tables.forEach(t => t.orders = []);
        renderSidebar();
        renderTables();
        saveState();
    }
});

// ===== عرض الطاولات =====
function renderTables() {
    tablesGrid.innerHTML = '';
    if (tables.length === 0) {
        tablesGrid.innerHTML = '<p style="color:#6b7280;text-align:center;">لا توجد طاولات. أضف طاولة جديدة.</p>';
        tableCounter.textContent = 'عدد الطاولات: 0';
        return;
    }
    tableCounter.textContent = `عدد الطاولات: ${tables.length}`;
    
    tables.forEach(table => {
        const total = calculateTotalForTable(table);
        
        let drinksHTML = '';
        drinks.forEach(drink => {
            const order = table.orders.find(o => o.drinkId === drink.id);
            const qty = order ? order.quantity : 0;
            const itemTotal = order ? drink.price * qty : 0;
            drinksHTML += `
                <div class="drink-row-inline">
                    <div class="drink-info">
                        <span class="emoji">${drink.emoji}</span>
                        <span class="name">${drink.name}</span>
                    </div>
                    <div class="drink-controls">
                        <button class="qty-btn minus" data-table-id="${table.id}" data-drink-id="${drink.id}">−</button>
                        <span class="drink-qty">${qty}</span>
                        <button class="qty-btn plus" data-table-id="${table.id}" data-drink-id="${drink.id}">+</button>
                    </div>
                    <span class="drink-item-total">${itemTotal} ج</span>
                </div>
            `;
        });

        const card = document.createElement('div');
        card.className = 'table-card';
        card.dataset.tableId = table.id;
        card.innerHTML = `
            <div class="card-header">
                <span class="title">
                    <span class="icon">🪑</span> طاولة ${table.number}
                </span>
                <div class="card-actions-header">
                    <button class="btn-small invoice" data-table-id="${table.id}">🧾</button>
                    <button class="btn-small close" data-table-id="${table.id}">✕</button>
                </div>
            </div>
            <hr class="divider" />
            <div class="table-drinks">
                ${drinksHTML}
            </div>
            <hr class="divider" />
            <div class="total-row">
                <span>الإجمالي</span>
                <span>${total} ج</span>
            </div>
        `;
        tablesGrid.appendChild(card);
    });

    // أحداث أزرار +/- داخل كل طاولة
    document.querySelectorAll('.qty-btn.minus').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const tableId = parseInt(btn.dataset.tableId);
            const drinkId = parseInt(btn.dataset.drinkId);
            const table = tables.find(t => t.id === tableId);
            if (!table) return;
            const order = table.orders.find(o => o.drinkId === drinkId);
            if (order) {
                if (order.quantity > 0) {
                    order.quantity--;
                    if (order.quantity === 0) {
                        table.orders = table.orders.filter(o => o.drinkId !== drinkId);
                    }
                }
                renderTables();
                saveState();
            }
        });
    });
    document.querySelectorAll('.qty-btn.plus').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const tableId = parseInt(btn.dataset.tableId);
            const drinkId = parseInt(btn.dataset.drinkId);
            const table = tables.find(t => t.id === tableId);
            if (!table) return;
            const drink = drinks.find(d => d.id === drinkId);
            if (!drink) return;
            const existing = table.orders.find(o => o.drinkId === drinkId);
            if (existing) {
                existing.quantity++;
            } else {
                table.orders.push({
                    drinkId: drink.id,
                    name: drink.name,
                    emoji: drink.emoji,
                    price: drink.price,
                    quantity: 1
                });
            }
            renderTables();
            saveState();
        });
    });

    // أحداث أزرار الفاتورة والحذف
    document.querySelectorAll('.btn-small.invoice').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const tableId = parseInt(btn.dataset.tableId);
            showInvoice(tableId);
        });
    });
    document.querySelectorAll('.btn-small.close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const tableId = parseInt(btn.dataset.tableId);
            if (confirm('حذف هذه الطاولة؟')) {
                tables = tables.filter(t => t.id !== tableId);
                renderTables();
                saveState();
            }
        });
    });
}

// ===== إضافة طاولة جديدة =====
function addTable() {
    const number = nextTableId++;
    const newTable = {
        id: generateId(),
        number: number,
        orders: []
    };
    tables.push(newTable);
    renderTables();
    saveState();
}
addTableBtn.addEventListener('click', addTable);

// ===== إضافة مشروب جديد =====
addDrinkBtn.addEventListener('click', () => {
    newDrinkName.value = '';
    newDrinkEmoji.value = '🧃';
    newDrinkPrice.value = 10;
    addDrinkModal.classList.add('active');
});
addDrinkModalClose.addEventListener('click', () => addDrinkModal.classList.remove('active'));
window.addEventListener('click', (e) => {
    if (e.target === addDrinkModal) addDrinkModal.classList.remove('active');
});
confirmAddDrink.addEventListener('click', () => {
    const name = newDrinkName.value.trim();
    const emoji = newDrinkEmoji.value.trim();
    const price = parseFloat(newDrinkPrice.value);
    if (!name || !emoji || isNaN(price) || price < 0) {
        alert('بيانات غير صحيحة');
        return;
    }
    drinks.push({
        id: nextDrinkId++,
        name: name,
        emoji: emoji,
        price: price
    });
    addDrinkModal.classList.remove('active');
    renderSidebar();
    renderTables();
    saveState();
});

// ===== عرض الفاتورة =====
function showInvoice(tableId) {
    const table = tables.find(t => t.id === tableId);
    if (!table) return;
    invoiceBody.innerHTML = '';
    if (table.orders.length === 0) {
        invoiceBody.innerHTML = '<p style="color:#6b7280;text-align:center;">لا توجد طلبات</p>';
    } else {
        table.orders.forEach(o => {
            const itemTotal = o.price * o.quantity;
            const row = document.createElement('div');
            row.className = 'invoice-item';
            row.innerHTML = `
                <span>${o.emoji} ${o.name} ×${o.quantity}</span>
                <span class="item-total">${itemTotal} ج</span>
            `;
            invoiceBody.appendChild(row);
        });
    }
    invoiceTotal.textContent = `الإجمالي: ${calculateTotalForTable(table)} ج`;
    invoiceModal.classList.add('active');
}
invoiceClose.addEventListener('click', () => invoiceModal.classList.remove('active'));
closeInvoice.addEventListener('click', () => invoiceModal.classList.remove('active'));
window.addEventListener('click', (e) => {
    if (e.target === invoiceModal) invoiceModal.classList.remove('active');
});

// ===== تسجيل الدخول =====
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (usernameInput.value.trim() === VALID_USERNAME && passwordInput.value.trim() === VALID_PASSWORD) {
        loginOverlay.style.display = 'none';
        appLayout.style.display = 'flex';
        loginMsg.textContent = '';
        initState();
        renderSidebar();
        renderTables();
        // إذا لم توجد طاولات، أضف واحدة
        if (tables.length === 0) {
            addTable();
        }
    } else {
        loginMsg.textContent = '❌ اسم المستخدم أو كلمة المرور غير صحيحة';
    }
});