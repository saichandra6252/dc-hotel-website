// DC Hotel & Resort: interactive logic
// Rooms, experiences, photos and prices live in index.html. Edit them there.

// LAUNCH: hotel WhatsApp number, digits only with country code, e.g. "919876543210".
// While this is empty, the forms tell guests that nothing was sent.
const HOTEL_WHATSAPP = "";

// Rupees per US dollar, for the approximate dollar display only. Checked 20 Dec 2026. Update monthly.
const USD_RATE = 92.35;

// GST on rooms above Rs 7,500 a night. Tax on extras varies, so the hotel confirms it.
const ROOM_GST = 0.18;

const SEATINGS = {
  "Saffron & Ember": ["7:00 PM", "8:00 PM", "9:00 PM", "9:45 PM"],          // open 7 PM - 11 PM
  "The Limestone Pavilion": ["8:00 AM", "10:00 AM", "1:00 PM", "4:00 PM"],  // open 7 AM - 6 PM
  "Obsidian Sky Bar": ["6:00 PM", "7:30 PM", "9:00 PM", "10:30 PM"]         // open 5:30 PM - 12:30 AM
};

const $ = id => document.getElementById(id);
const $$ = sel => [...document.querySelectorAll(sel)];

/* ---------- Money ---------- */
let currency = "INR";
const rupees = n => "₹" + Math.round(n).toLocaleString("en-IN");
const money = n => currency === "USD" ? "$" + Math.round(n / USD_RATE).toLocaleString("en-US") : rupees(n);

function renderPrices() {
  $$(".money").forEach(el => { el.textContent = money(Number(el.dataset.inr)); });
  updateItineraryBar();
  updateSummary();
}

$("currencyToggle").addEventListener("click", () => {
  currency = currency === "INR" ? "USD" : "INR";
  $$(".curr-opt").forEach(el => el.classList.toggle("active", el.dataset.curr === currency));
  $("currencyToggle").setAttribute("aria-label", currency === "INR" ? "Show prices in US dollars" : "Show prices in rupees");
  $("usdNote").classList.toggle("hidden", currency === "INR");
  renderPrices();
});

/* ---------- Dates (always hotel time, wherever the guest is) ---------- */
const isoDate = d => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const daysAhead = n => isoDate(new Date(Date.now() + n * 86400000));
const addDays = (iso, n) => new Date(Date.parse(iso) + n * 86400000).toISOString().slice(0, 10);
const nightsBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

function timeHasPassed(iso, time) {
  const [, h, m, half] = time.match(/(\d+):(\d+) (AM|PM)/);
  const hour24 = (Number(h) % 12) + (half === "PM" ? 12 : 0);
  return new Date(`${iso}T${String(hour24).padStart(2, "0")}:${m}:00+05:30`) <= new Date();
}

/* ---------- Header ---------- */
const menuBtn = $("mobileMenuBtn");
function setMenu(open) {
  $("navLinks").classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
}
menuBtn.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
$("navLinks").addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });

const onScroll = () => $("siteHeader").classList.toggle("scrolled", window.scrollY > 50);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- Filters and tabs ---------- */
function setupFilter(barId, buttonKey, itemSelector, itemKey) {
  $(barId).addEventListener("click", e => {
    const btn = e.target.closest("button");
    if (!btn) return;
    $$(`#${barId} button`).forEach(b => {
      b.classList.toggle("active", b === btn);
      b.setAttribute("aria-pressed", String(b === btn));
    });
    const want = btn.dataset[buttonKey];
    $$(itemSelector).forEach(el => el.classList.toggle("hidden", want !== "all" && el.dataset[itemKey] !== want));
  });
}
setupFilter("suiteFilters", "filter", ".suite-card", "cat");
setupFilter("experienceTabs", "tab", ".exp-card", "tabPanel");
setupFilter("galleryFilters", "gfilter", ".gallery-item", "cat");

/* ---------- Dialogs ---------- */
function openDialog(id) {
  setMenu(false);
  $(id).showModal();
}
$$("dialog").forEach(dlg => {
  dlg.addEventListener("mousedown", e => { if (e.target === dlg) dlg.close(); });
  dlg.querySelector("[data-close]").addEventListener("click", () => dlg.close());
});
document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

/* ---------- Experiences ---------- */
const chosenExperiences = () => $$(".exp-card.selected").map(card => ({
  title: card.querySelector("h3").textContent,
  dur: card.querySelector(".exp-dur").textContent,
  inr: Number(card.dataset.inr)
}));
const sumOf = list => list.reduce((total, item) => total + item.inr, 0);

$("experiencesGrid").addEventListener("click", e => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const on = btn.closest(".exp-card").classList.toggle("selected");
  btn.classList.toggle("btn-dark", on);
  btn.classList.toggle("btn-gold", !on);
  btn.setAttribute("aria-pressed", String(on));
  btn.textContent = on ? "Added ✓" : "Add to Stay";
  updateItineraryBar();
  updateSummary();
});

function updateItineraryBar() {
  const list = chosenExperiences();
  $("itinCount").textContent = `${list.length} experience${list.length === 1 ? "" : "s"} selected`;
  $("itinTotal").textContent = `Total: ${money(sumOf(list))}`;
}

$("reviewItinerary").addEventListener("click", () => {
  const list = chosenExperiences();
  $("itinFeedback").classList.add("hidden");
  $("itineraryList").replaceChildren(...(list.length ? list.map(item => {
    const line = document.createElement("div");
    line.className = "sum-line";
    const name = document.createElement("span");
    name.textContent = `${item.title} (${item.dur})`;
    const price = document.createElement("strong");
    price.textContent = money(item.inr);
    line.append(name, price);
    return line;
  }) : [Object.assign(document.createElement("p"), { className: "muted", textContent: "You haven't added any wellness or excursion experiences yet." })]));
  $("itinModalTotal").textContent = money(sumOf(list));
  openDialog("itineraryModal");
});

/* ---------- Suite details ---------- */
const suiteCard = id => document.querySelector(`.suite-card[data-suite="${id}"]`);

function openSuite(id) {
  const card = suiteCard(id);
  const text = sel => card.querySelector(sel).textContent;
  $("sdImage").src = card.querySelector("img").src;
  $("sdImage").alt = card.querySelector("img").alt;
  $("sdMeta").textContent = `${text(".suite-badge")} · ${text(".suite-meta").split(" · ")[0]}`;
  $("sdName").textContent = text("h3");
  $("sdDesc").textContent = text(".suite-desc");
  $("sdAmenities").replaceChildren(...[...card.querySelectorAll(".amenity-chip")].map(chip => chip.cloneNode(true)));
  $("sdRate").dataset.inr = card.dataset.rate;
  $("sdRate").textContent = money(Number(card.dataset.rate));
  $("sdBook").dataset.id = id;
  openDialog("suiteModal");
}
$("sdBook").addEventListener("click", () => {
  $("suiteModal").close();
  openBooking($("sdBook").dataset.id);
});

/* ---------- Gallery ---------- */
let lightboxItems = [];
let lightboxIndex = 0;
function showPhoto(index) {
  lightboxIndex = (index + lightboxItems.length) % lightboxItems.length;
  const img = lightboxItems[lightboxIndex].querySelector("img");
  $("lbImage").src = img.src;
  $("lbImage").alt = img.alt;
  $("lbCaption").textContent = img.alt;
}
$("galleryGrid").addEventListener("click", e => {
  const item = e.target.closest(".gallery-item");
  if (!item) return;
  lightboxItems = $$(".gallery-item:not(.hidden)");
  showPhoto(lightboxItems.indexOf(item));
  openDialog("lightboxModal");
});
$$("[data-move]").forEach(btn => btn.addEventListener("click", () => showPhoto(lightboxIndex + Number(btn.dataset.move))));
$("lightboxModal").addEventListener("keydown", e => {
  if (e.key === "ArrowRight") showPhoto(lightboxIndex + 1);
  if (e.key === "ArrowLeft") showPhoto(lightboxIndex - 1);
});

/* ---------- Validation ---------- */
const checkName = id => $(id).setCustomValidity(/\p{L}.*\p{L}/u.test($(id).value) ? "" : "Please enter your name.");
function checkPhone(id) {
  const phone = $(id).value.replace(/[\s()-]/g, "");
  const ok = /^((\+?91|0)?[6-9]\d{9}|\+(?!91)\d{8,15})$/.test(phone);
  $(id).setCustomValidity(ok ? "" : "Please enter a valid mobile number, e.g. +91 98765 43210.");
}

// Shared by the quick bar ("qb") and the booking form ("bk").
function checkStay(prefix) {
  const [checkIn, checkOut, guests] = ["CheckIn", "CheckOut", "Guests"].map(name => $(prefix + name));
  const max = Number(suiteCard($(prefix + "Suite").value).dataset.max);
  const inOk = checkIn.value >= daysAhead(0) && checkIn.value <= daysAhead(365);
  checkIn.setCustomValidity(!checkIn.value || inOk ? "" : "Please choose a check-in date within the next 12 months.");
  checkOut.setCustomValidity(!checkOut.value || checkOut.value > checkIn.value ? "" : "Check-out must be after check-in.");
  guests.setCustomValidity(Number(guests.value) <= max ? "" : `This stay takes up to ${max} guests. Please choose a larger one.`);
}

// When check-in moves past check-out, move check-out along with it.
function syncCheckOut(prefix) {
  const checkIn = $(prefix + "CheckIn").value;
  if (!checkIn || checkIn < daysAhead(0)) return;
  const checkOut = $(prefix + "CheckOut");
  checkOut.min = addDays(checkIn, 1);
  if (checkOut.value && checkOut.value <= checkIn) checkOut.value = checkOut.min;
}

// Validation runs on every change, and again just before the browser's own check on submit.
function setupValidation(form, validate) {
  form.addEventListener("input", validate);
  form.querySelector("[type=submit]").addEventListener("click", validate);
}

/* ---------- WhatsApp hand-off ---------- */
function showReceipt(box, title, text, link) {
  // textContent only: guest input must never be inserted as HTML.
  const strong = document.createElement("strong");
  strong.textContent = title;
  box.replaceChildren(strong, document.createElement("br"), text + " ");
  if (link) {
    const a = document.createElement("a");
    a.href = link.href;
    a.textContent = link.text;
    if (link.href.startsWith("https:")) { a.target = "_blank"; a.rel = "noopener"; }
    box.append(a);
  }
  box.classList.remove("hidden");
  box.focus();
}

function sendRequest(box, lines, summary) {
  if (!HOTEL_WHATSAPP) {
    const phone = $("hotelPhone");
    showReceipt(box, "Online requests are not active yet", "Nothing was sent. Please call the hotel:", { href: phone.href, text: phone.textContent });
    return;
  }
  const url = `https://wa.me/${HOTEL_WHATSAPP}?text=${encodeURIComponent(lines.filter(Boolean).join("\n"))}`;
  window.open(url, "_blank", "noopener");
  showReceipt(box, "One last step: press Send in WhatsApp", `${summary} The hotel will reply to confirm.`, { href: url, text: "WhatsApp did not open? Tap here" });
}

const val = id => $(id).value.trim();

/* ---------- Booking ---------- */
const bookingForm = $("bookingForm");
const transferBox = bookingForm.querySelector('[value="maybach"]');

function getQuote() {
  const card = suiteCard($("bkSuite").value);
  const nights = nightsBetween($("bkCheckIn").value, $("bkCheckOut").value);
  const addons = $$("#bookingForm .addon-item input:checked").map(cb => ({
    title: cb.parentElement.querySelector("span").textContent,
    inr: Number(cb.dataset.inr)
  }));
  const experiences = chosenExperiences();
  const rate = Number(card.dataset.rate);
  const base = rate * nights;
  const gst = base * ROOM_GST;
  return {
    name: card.querySelector("h3").textContent,
    valid: nights >= 1, nights, rate, base, gst, addons, experiences,
    total: base + gst + sumOf(addons) + sumOf(experiences)
  };
}

function updateSummary() {
  // Some stays already include an airport transfer, so never charge for it twice.
  const included = "transfer" in suiteCard($("bkSuite").value).dataset;
  transferBox.disabled = included;
  if (included) transferBox.checked = false;
  const priceTag = transferBox.parentElement.querySelector(".money");
  priceTag.textContent = included ? "Transfer included" : money(Number(priceTag.dataset.inr));

  const q = getQuote();
  $("sumSuiteName").textContent = q.name;
  $("sumRate").textContent = `${money(q.rate)}/nt`;
  $("sumNights").textContent = q.valid ? `${q.nights} night${q.nights === 1 ? "" : "s"}` : "Choose valid dates";
  $("sumBase").textContent = q.valid ? money(q.base) : "—";
  $("sumAddons").textContent = money(sumOf(q.addons));
  $("sumExpLine").classList.toggle("hidden", !q.experiences.length);
  $("sumExpLabel").textContent = `Experiences (${q.experiences.length})`;
  $("sumExp").textContent = money(sumOf(q.experiences));
  $("sumTax").textContent = q.valid ? money(q.gst) : "—";
  $("sumTotal").textContent = q.valid ? money(q.total) : "—";
}

function validateBooking() {
  checkStay("bk");
  checkName("bkName");
  checkPhone("bkPhone");
}

function openBooking(suiteId) {
  if (suiteId) $("bkSuite").value = suiteId;
  $("bookingReceipt").classList.add("hidden");
  bookingForm.classList.remove("hidden");
  syncCheckOut("bk");
  updateSummary();
  openDialog("bookingModal");
}

setupValidation(bookingForm, validateBooking);
bookingForm.addEventListener("change", e => {
  if (e.target.id === "bkCheckIn") syncCheckOut("bk");
  validateBooking();
  updateSummary();
});
bookingForm.addEventListener("submit", e => {
  e.preventDefault();
  const q = getQuote();
  const titles = list => list.map(item => item.title).join(", ");
  bookingForm.classList.add("hidden");
  sendRequest($("bookingReceipt"), [
    "New stay request",
    `Name: ${val("bkName")}`,
    `Phone: ${val("bkPhone")}`,
    `Email: ${val("bkEmail")}`,
    `Stay: ${q.name}`,
    `Dates: ${val("bkCheckIn")} to ${val("bkCheckOut")} (${q.nights} night${q.nights === 1 ? "" : "s"})`,
    `Guests: ${val("bkGuests")}`,
    q.addons.length && `Extras: ${titles(q.addons)}`,
    q.experiences.length && `Experiences: ${titles(q.experiences)}`,
    `Website estimate: ${rupees(q.total)} (includes 18% GST on room only)`
  ], `Your request for ${q.name}, ${val("bkCheckIn")} to ${val("bkCheckOut")}, is ready.`);
});

/* ---------- Quick booking bar ---------- */
const quickForm = $("quickBookForm");
setupValidation(quickForm, () => checkStay("qb"));
quickForm.addEventListener("change", e => {
  if (e.target.id === "qbCheckIn") syncCheckOut("qb");
  checkStay("qb");
});
quickForm.addEventListener("submit", e => {
  e.preventDefault();
  ["CheckIn", "CheckOut", "Guests"].forEach(name => { $("bk" + name).value = $("qb" + name).value; });
  openBooking($("qbSuite").value);
});

/* ---------- Dining ---------- */
const diningForm = $("diningForm");
function validateDining() {
  const date = $("dnDate").value;
  const inRange = date >= daysAhead(0) && date <= daysAhead(365);
  $("dnDate").setCustomValidity(!date || inRange ? "" : "Please choose a date within the next 12 months.");
  $("dnTime").setCustomValidity(date && inRange && timeHasPassed(date, $("dnTime").value) ? "This time has already passed. Please choose a later one." : "");
  checkName("dnName");
  checkPhone("dnPhone");
}
function openDining(venue) {
  $("diningVenueTitle").textContent = venue;
  $("dnTime").replaceChildren(...SEATINGS[venue].map(time => new Option(time, time)));
  $("diningReceipt").classList.add("hidden");
  diningForm.classList.remove("hidden");
  openDialog("diningModal");
}
setupValidation(diningForm, validateDining);
diningForm.addEventListener("submit", e => {
  e.preventDefault();
  const venue = $("diningVenueTitle").textContent;
  diningForm.classList.add("hidden");
  sendRequest($("diningReceipt"), [
    "New table request",
    `Restaurant: ${venue}`,
    `Date: ${val("dnDate")} at ${val("dnTime")}`,
    `Party: ${val("dnGuests")}`,
    `Name: ${val("dnName")}`,
    `Phone: ${val("dnPhone")}`
  ], `Your table request for ${venue}, ${val("dnDate")} at ${val("dnTime")}, is ready.`);
});

/* ---------- Concierge itinerary ---------- */
$("sendItinerary").addEventListener("click", () => {
  const list = chosenExperiences();
  if (!list.length) {
    showReceipt($("itinFeedback"), "Nothing selected yet", "Please add at least one experience first.");
    return;
  }
  sendRequest($("itinFeedback"), [
    "New experience request",
    ...list.map(item => `- ${item.title} (${item.dur}): ${rupees(item.inr)}`),
    `Website estimate: ${rupees(sumOf(list))} before tax`
  ], "Your experience request is ready.");
});

/* ---------- Open buttons ---------- */
document.addEventListener("click", e => {
  const btn = e.target.closest("[data-book], [data-details], [data-dining]");
  if (!btn) return;
  if ("book" in btn.dataset) openBooking(btn.dataset.book);
  else if ("details" in btn.dataset) openSuite(btn.dataset.details);
  else openDining(btn.dataset.dining);
});

/* ---------- Start ---------- */
["qbCheckIn", "bkCheckIn", "dnDate"].forEach(id => {
  $(id).min = daysAhead(0);
  $(id).max = daysAhead(365);
  $(id).value = daysAhead(3);
});
["qbCheckOut", "bkCheckOut"].forEach(id => { $(id).value = daysAhead(5); });
["qb", "bk"].forEach(syncCheckOut);
renderPrices();
