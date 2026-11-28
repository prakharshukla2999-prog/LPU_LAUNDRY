const garments = [
  { name: "Shirts",        dry: 60,  steam: 10,  normal: 30  },
  { name: "Trousers",      dry: 80,  steam: 25,  normal: 40  },
  { name: "Suits",         dry: 300, steam: 100, normal: 150 },
  { name: "Silk Sarees",   dry: 250, steam: 80,  normal: 120 },
  { name: "Woolen Coats",  dry: 350, steam: 120, normal: 200 },
  { name: "Heavy Blankets", dry: 400, steam: 150, normal: 250 }
];
const washLabels = { dry: "Dry Clean", steam: "Steam Press", normal: "Normal Wash" };
const stages = ["Received", "In Cleaning", "Steam Ironed", "Ready for Pickup"];

const EXPRESS_RATE = 0.25;
const rowsBox     = document.getElementById("garment-rows");
const expressBox  = document.getElementById("express");
const orderForm   = document.getElementById("order-form");
const formError   = document.getElementById("form-error");
const ticketArea  = document.getElementById("ticket-area");
const trackInput  = document.getElementById("track-input");
const trackBtn    = document.getElementById("track-btn");
const trackMsg    = document.getElementById("track-message");
const trackResult = document.getElementById("track-result");
const advanceBtn  = document.getElementById("advance-btn");
let shownToken = null;
function loadOrders() {
  try {
    return JSON.parse(localStorage.getItem("laundryOrders")) || {};
  } catch (error) {
    return {};
  }
}

function saveOrders(orders) {
  try {
    localStorage.setItem("laundryOrders", JSON.stringify(orders));
  } catch (error) {
    console.log("Could not save orders", error);
  }
}
function buildRows() {
  garments.forEach(function (item, index) {
    const row = document.createElement("tr");
    row.innerHTML =
      "<td>" + item.name + "</td>" +
      '<td><select data-index="' + index + '" class="wash">' +
        '<option value="dry">Dry Clean</option>' +
        '<option value="steam">Steam Press</option>' +
        '<option value="normal">Normal Wash</option>' +
      "</select></td>" +
      '<td><input type="number" min="0" max="50" value="0" data-index="' + index + '" class="qty"></td>' +
      '<td class="amount" id="line-' + index + '">₹0.00</td>';
    rowsBox.appendChild(row);
  });
}
function money(number) {
  return "₹" + number.toFixed(2);
}
function calculateBill() {
  const washSelects = document.querySelectorAll(".wash");
  const qtyInputs   = document.querySelectorAll(".qty");
  const items = [];
  let subtotal = 0;

  garments.forEach(function (item, index) {
    const wash = washSelects[index].value;
    const qty  = Math.max(0, parseInt(qtyInputs[index].value) || 0);
    const lineTotal = item[wash] * qty;

    document.getElementById("line-" + index).textContent = money(lineTotal);
    subtotal += lineTotal;

    if (qty > 0) {
      items.push({ name: item.name, wash: washLabels[wash], qty: qty, lineTotal: lineTotal });
    }
  });

  const surcharge = expressBox.checked ? subtotal * EXPRESS_RATE : 0;
  return { items: items, subtotal: subtotal, surcharge: surcharge, total: subtotal + surcharge };
}

function updateBill() {
  const bill = calculateBill();
  document.getElementById("bill-subtotal").textContent  = money(bill.subtotal);
  document.getElementById("bill-surcharge").textContent = money(bill.surcharge);
  document.getElementById("bill-total").textContent     = money(bill.total);
}
function makeToken(orders) {
  let token;
  do {
    token = String(Math.floor(10000 + Math.random() * 90000));
  } while (orders[token]);
  return token;
}

orderForm.addEventListener("submit", function (event) {
  event.preventDefault(); 

  const name  = document.getElementById("cust-name").value.trim();
  const phone = document.getElementById("cust-phone").value.trim();
  const bill  = calculateBill();
  if (name === "") {
    formError.textContent = "Enter the customer name.";
    return;
  }
  if (!/^[0-9]{10}$/.test(phone)) {
    formError.textContent = "Enter a 10-digit phone number.";
    return;
  }
  if (bill.items.length === 0) {
    formError.textContent = "Add at least one garment (set a quantity above 0).";
    return;
  }
  formError.textContent = "";

  const orders = loadOrders();
  const token  = makeToken(orders);

  orders[token] = {
    name: name,
    phone: phone,
    items: bill.items,
    total: bill.total,
    express: expressBox.checked,
    stage: 0 
  };
  saveOrders(orders);
  document.getElementById("ticket-token").textContent = token;
  document.getElementById("ticket-info").textContent =
    name + " · " + bill.items.length + " item type(s) · " + money(bill.total);
  ticketArea.hidden = false;
  ticketArea.scrollIntoView({ behavior: "smooth" });
  orderForm.reset();
  updateBill();
});
function showOrder(token) {
  const order = loadOrders()[token];
  shownToken = token;

  document.getElementById("track-summary").textContent =
    "Order " + token + " for " + order.name + " · " + money(order.total) +
    (order.express ? " · Express" : "");
  const list = document.getElementById("steps");
  list.innerHTML = "";
  stages.forEach(function (stageName, index) {
    const li = document.createElement("li");
    li.textContent = stageName;
    if (index < order.stage) li.className = "done";
    if (index === order.stage) li.className = "current";
    list.appendChild(li);
  });

  advanceBtn.hidden = order.stage >= stages.length - 1; // nothing more to do at the last stage
  trackResult.hidden = false;
}

trackBtn.addEventListener("click", function () {
  const token = trackInput.value.trim();
  const orders = loadOrders();

  if (!/^[0-9]{5}$/.test(token)) {
    trackMsg.textContent = "A token has exactly 5 digits.";
    trackResult.hidden = true;
  } else if (!orders[token]) {
    trackMsg.textContent = "No order found for " + token + ". Check the token and try again.";
    trackResult.hidden = true;
  } else {
    trackMsg.textContent = "";
    showOrder(token);
  }
});
trackInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") trackBtn.click();
});
advanceBtn.addEventListener("click", function () {
  const orders = loadOrders();
  if (orders[shownToken] && orders[shownToken].stage < stages.length - 1) {
    orders[shownToken].stage += 1;
    saveOrders(orders);
    showOrder(shownToken);
  }
});
buildRows();
orderForm.addEventListener("input", updateBill);
orderForm.addEventListener("change", updateBill);
updateBill();
