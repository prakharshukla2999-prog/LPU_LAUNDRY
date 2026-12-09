const garments = [
  { name: "Shirts",         dry: 60,  steam: 10,  normal: 30  },
  { name: "Trousers",       dry: 80,  steam: 25,  normal: 40  },
  { name: "Suits",          dry: 300, steam: 100, normal: 150 },
  { name: "Silk Sarees",    dry: 250, steam: 80,  normal: 120 },
  { name: "Woolen Coats",   dry: 350, steam: 120, normal: 200 },
  { name: "Heavy Blankets", dry: 400, steam: 150, normal: 250 }
];
const washTypes = { dry: "Dry Clean", steam: "Steam Press", normal: "Normal Wash" };
const stages = ["Received", "In Cleaning", "Steam Ironed", "Ready for Pickup"];
const $ = id => document.getElementById(id);
const money = n => "₹" + n.toFixed(2);
const getOrders = () => JSON.parse(localStorage.getItem("orders") || "{}");
const saveOrders = orders => localStorage.setItem("orders", JSON.stringify(orders));
let currentToken = null;

let options = "";
for (const key in washTypes) options += `<option value="${key}">${washTypes[key]}</option>`;

garments.forEach((g, i) => {
  $("garment-rows").innerHTML += `<tr>
    <td>${g.name}</td>
    <td><select id="wash-${i}">${options}</select></td>
    <td><input type="number" id="qty-${i}" class="qty" min="0" max="50" value="0"></td>
    <td id="line-${i}">₹0.00</td>
  </tr>`;
});
function getBill() {
  const items = [];
  let subtotal = 0;

  garments.forEach((g, i) => {
    const wash = $("wash-" + i).value;
    const qty = Math.max(0, parseInt($("qty-" + i).value) || 0);
    const amount = g[wash] * qty;
    $("line-" + i).textContent = money(amount);
    subtotal += amount;
    if (qty > 0) items.push({ name: g.name, wash: washTypes[wash], qty, amount });
  });

  const surcharge = $("express").checked ? subtotal * 0.25 : 0;
  return { items, subtotal, surcharge, total: subtotal + surcharge };
}

function updateBill() {
  const bill = getBill();
  $("bill-subtotal").textContent = money(bill.subtotal);
  $("bill-surcharge").textContent = money(bill.surcharge);
  $("bill-total").textContent = money(bill.total);
}
$("order-form").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("cust-name").value.trim();
  const phone = $("cust-phone").value.trim();
  const bill = getBill();

  let error = "";
  if (!name) error = "Enter the customer name.";
  else if (!/^\d{10}$/.test(phone)) error = "Enter a 10-digit phone number.";
  else if (bill.items.length === 0) error = "Add at least one garment.";
  $("form-error").textContent = error;
  if (error) return;

  const orders = getOrders();
  let token;
  do token = String(10000 + Math.floor(Math.random() * 90000)); while (orders[token]);

  orders[token] = { name, phone, items: bill.items, total: bill.total, express: $("express").checked, stage: 0 };
  saveOrders(orders);

  $("ticket-token").textContent = token;
  $("ticket-info").textContent = `${name} · ${bill.items.length} item type(s) · ${money(bill.total)}`;
  $("ticket-area").hidden = false;
  $("ticket-area").scrollIntoView({ behavior: "smooth" });
  e.target.reset();
  updateBill();
});
function showOrder(token) {
  const order = getOrders()[token];
  currentToken = token;

  $("track-summary").textContent =
    `Order ${token} for ${order.name} · ${money(order.total)}` + (order.express ? " · Express" : "");

  $("steps").innerHTML = stages.map((stage, i) => {
    const cls = i < order.stage ? "done" : i === order.stage ? "current" : "";
    return `<li class="${cls}">${stage}</li>`;
  }).join("");

  $("advance-btn").hidden = order.stage === stages.length - 1;
  $("track-result").hidden = false;
}

$("track-btn").addEventListener("click", () => {
  const token = $("track-input").value.trim();
  const found = getOrders()[token];
  $("track-message").textContent = found ? "" : "No order found. Check your 5-digit token.";
  $("track-result").hidden = !found;
  if (found) showOrder(token);
});

$("track-input").addEventListener("keydown", e => {
  if (e.key === "Enter") $("track-btn").click();
});

$("advance-btn").addEventListener("click", () => {
  const orders = getOrders();
  orders[currentToken].stage++;
  saveOrders(orders);
  showOrder(currentToken);
});

// Start
$("order-form").addEventListener("input", updateBill);
updateBill();
