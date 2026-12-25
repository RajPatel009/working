(function () {
  const LANDMARKS = [
    { id: 'bus', label: 'Ponda Bus Stand', lat: 15.4034, lng: 74.0152 },
    { id: 'gec', label: 'Farmagudi / GEC Circle', lat: 15.4148, lng: 73.9877 },
    { id: 'tisk', label: 'Tisk Ponda', lat: 15.4067, lng: 74.0081 },
    { id: 'curti', label: 'Curti Junction', lat: 15.3948, lng: 74.0276 },
  ];

  const TYPE_LABELS = {
    restaurant: 'Restaurant',
    cafe: 'Cafe',
    bar: 'Bar',
    hotel_restaurant: 'Hotel restaurant',
    dhaba: 'Dhaba',
    food_stall: 'Food stall',
  };

  const daysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString();

  const state = {
    view: 'search', // 'search' | 'results' | 'place' | 'admin'
    placeId: null,
    resultsTab: 'list', // 'list' | 'map'
    mapPinId: null,
    showOriginMap: false,
    role: 'guest', // 'guest' | 'user' | 'admin'
    points: 15,
    adminTab: 'queue',
    notice: null,
    error: null,

    budget: 800,
    people: 2,
    diet: 'any',
    travelMode: 'two_wheeler',
    includeDrinks: false,
    origin: { ...LANDMARKS[0], source: 'default' },

    filterType: 'all',
    filterVegOnly: false,
    filterOpenNow: false,

    rates: {
      twoWheelerPerKm: 2.5,
      taxiMinFare: 150,
      taxiPerKm: 25,
      taxiHighMultiplier: 1.25,
      roadFactor: 1.3,
    },

    reportItemId: null,
    reportPrice: '',
    reportNote: '',
    submissions: [],

    places: [
      {
        id: 'sample-6',
        name: 'SAMPLE Bus Stand Ros Omelette Cart',
        placeType: 'food_stall',
        area: 'Khadpabandh, Ponda',
        address: 'Evening Food Lane, Near Bus Stand, Ponda',
        lat: 15.4041,
        lng: 74.0161,
        hours: [{ open: '08:00', close: '22:30' }],
        gstRate: 0,
        alcoholTaxRate: 0,
        pricesIncludeTax: true,
        fssaiRating: null,
        isVegOnly: false,
        isSample: true,
        items: [
          { id: 'i6-2', section: 'Evening Specials', name: 'Veg Cutlet Pav Plate (2 pcs)', role: 'main', isVeg: true, isAlcohol: false, serves: 1, price: 60, checkedAt: daysAgo(1), checks: 9 },
          { id: 'i6-1', section: 'Evening Specials', name: 'Double Ros Omelette + 2 Pav', role: 'main', isVeg: false, isAlcohol: false, serves: 1, price: 80, checkedAt: daysAgo(1), checks: 11 },
        ],
      },
      {
        id: 'sample-8',
        name: 'SAMPLE Shantinagar Pao & Cutlet Corner',
        placeType: 'food_stall',
        area: 'Shantinagar, Ponda',
        address: 'Shantinagar Main Cross, Ponda',
        lat: 15.3982,
        lng: 74.0119,
        hours: [{ open: '08:00', close: '20:30' }],
        gstRate: 0,
        alcoholTaxRate: 0,
        pricesIncludeTax: true,
        fssaiRating: null,
        isVegOnly: true,
        isSample: true,
        items: [
          { id: 'i8-1', section: 'Snacks & Combos', name: 'Bhaji Pao Plate + Tea', role: 'main', isVeg: true, isAlcohol: false, serves: 1, price: 70, checkedAt: daysAgo(7), checks: 5 },
          { id: 'i8-2', section: 'Snacks & Combos', name: 'Special Misal Pav Combo', role: 'main', isVeg: true, isAlcohol: false, serves: 1, price: 105, checkedAt: daysAgo(7), checks: 4 },
        ],
      },
      {
        id: 'sample-2',
        name: 'SAMPLE Farmagudi Chai & Toast',
        placeType: 'cafe',
        area: 'Farmagudi, Ponda',
        address: 'Opp. Engineering College Road, Farmagudi',
        lat: 15.4153,
        lng: 73.9891,
        hours: [{ open: '08:00', close: '21:30' }],
        gstRate: 5,
        alcoholTaxRate: 22,
        pricesIncludeTax: true,
        fssaiRating: null,
        isVegOnly: false,
        isSample: true,
        items: [
          { id: 'i2-1', section: 'Sandwiches & Bowls', name: 'Masala Cheese Toastie', role: 'main', isVeg: true, isAlcohol: false, serves: 1, price: 95, checkedAt: daysAgo(2), checks: 7 },
          { id: 'i2-2', section: 'Sandwiches & Bowls', name: 'Chicken Cafreal Roll', role: 'main', isVeg: false, isAlcohol: false, serves: 1, price: 140, checkedAt: daysAgo(9), checks: 3 },
          { id: 'i2-3', section: 'Tea & Coffee', name: 'Cold Coffee', role: 'drink', isVeg: true, isAlcohol: false, serves: 1, price: 80, checkedAt: daysAgo(2), checks: 6 },
        ],
      },
      {
        id: 'sample-3',
        name: 'SAMPLE Old Market Veg Bhojanalay',
        placeType: 'restaurant',
        area: 'Ponda Market',
        address: 'Behind Municipal Market, Ponda',
        lat: 15.4021,
        lng: 74.0148,
        hours: [{ open: '07:30', close: '22:00' }],
        gstRate: 5,
        alcoholTaxRate: 22,
        pricesIncludeTax: true,
        fssaiRating: '4.5 / 5',
        isVegOnly: true,
        isSample: true,
        items: [
          { id: 'i3-1', section: 'Meals & Tiffin', name: 'Mini Veg Thali', role: 'main', isVeg: true, isAlcohol: false, serves: 1, price: 110, checkedAt: daysAgo(3), checks: 8 },
          { id: 'i3-2', section: 'Meals & Tiffin', name: 'Special Paneer Pulao Meal', role: 'main', isVeg: true, isAlcohol: false, serves: 1, price: 175, checkedAt: daysAgo(15), checks: 3 },
        ],
      },
      {
        id: 'sample-1',
        name: 'SAMPLE Konkan Spice Kitchen',
        placeType: 'restaurant',
        area: 'Tisk, Ponda',
        address: 'Near Tisk Market, Ponda, Goa',
        lat: 15.4076,
        lng: 74.0102,
        hours: [{ open: '11:30', close: '23:00' }],
        gstRate: 5,
        alcoholTaxRate: 22,
        pricesIncludeTax: false,
        fssaiRating: '4 / 5',
        isVegOnly: false,
        isSample: true,
        items: [
          { id: 'i1-1', section: 'Thalis & Mains', name: 'Veg Goan Thali', role: 'main', isVeg: true, isAlcohol: false, serves: 1, price: 140, checkedAt: daysAgo(4), checks: 5 },
          { id: 'i1-3', section: 'Thalis & Mains', name: 'Chicken Xacuti + 2 Poi', role: 'main', isVeg: false, isAlcohol: false, serves: 1, price: 210, checkedAt: daysAgo(12), checks: 3 },
          { id: 'i1-2', section: 'Thalis & Mains', name: 'Kingfish Curry Rice Thali', role: 'main', isVeg: false, isAlcohol: false, serves: 1, price: 240, checkedAt: daysAgo(6), checks: 4 },
          { id: 'i1-4', section: 'Starters & Sides', name: 'Rava Fried Mackerel', role: 'starter', isVeg: false, isAlcohol: false, serves: 2, price: 190, checkedAt: daysAgo(35), checks: 2 },
        ],
      },
      {
        id: 'sample-9',
        name: 'SAMPLE Upper Bazar Rooftop Cafe',
        placeType: 'cafe',
        area: 'Upper Bazar, Ponda',
        address: '2nd Floor, Bazar Arcade, Ponda',
        lat: 15.4052,
        lng: 74.0132,
        hours: [{ open: '10:30', close: '22:30' }],
        gstRate: 5,
        alcoholTaxRate: 22,
        pricesIncludeTax: false,
        fssaiRating: '4 / 5',
        isVegOnly: false,
        isSample: true,
        items: [
          { id: 'i9-1', section: 'Pizzas & Pasta', name: 'Margherita Thin Pizza (Serves 2)', role: 'main', isVeg: true, isAlcohol: false, serves: 2, price: 280, checkedAt: daysAgo(10), checks: 3 },
          { id: 'i9-2', section: 'Pizzas & Pasta', name: 'Peri-Peri Chicken Pasta', role: 'main', isVeg: false, isAlcohol: false, serves: 1, price: 260, checkedAt: daysAgo(10), checks: 2 },
          { id: 'i9-3', section: 'Shakes', name: 'Mango Thick Shake', role: 'drink', isVeg: true, isAlcohol: false, serves: 1, price: 120, checkedAt: daysAgo(14), checks: 2 },
        ],
      },
      {
        id: 'sample-5',
        name: 'SAMPLE Curti Highway Dhaba',
        placeType: 'dhaba',
        area: 'Curti, Ponda',
        address: 'NH-748 Curti Bypass, Ponda',
        lat: 15.3924,
        lng: 74.0324,
        hours: [{ open: '11:00', close: '23:59' }],
        gstRate: 5,
        alcoholTaxRate: 22,
        pricesIncludeTax: false,
        fssaiRating: null,
        isVegOnly: false,
        isSample: true,
        items: [
          { id: 'i5-3', section: 'Tandoor & Curries', name: 'Egg Bhurji Meal', role: 'main', isVeg: false, isAlcohol: false, serves: 1, price: 140, checkedAt: daysAgo(5), checks: 4 },
          { id: 'i5-1', section: 'Tandoor & Curries', name: 'Dal Tadka + 3 Butter Rotis', role: 'main', isVeg: true, isAlcohol: false, serves: 1, price: 150, checkedAt: daysAgo(5), checks: 3 },
          { id: 'i5-2', section: 'Tandoor & Curries', name: 'Butter Chicken Half (Serves 2)', role: 'main', isVeg: false, isAlcohol: false, serves: 2, price: 360, checkedAt: daysAgo(38), checks: 2 },
        ],
      },
      {
        id: 'sample-4',
        name: 'SAMPLE Bandora Courtyard Tavern',
        placeType: 'bar',
        area: 'Bandora, Ponda',
        address: 'Bandora Main Road, Ponda',
        lat: 15.4112,
        lng: 73.9985,
        hours: [{ open: '12:00', close: '23:30' }],
        gstRate: 5,
        alcoholTaxRate: 22,
        pricesIncludeTax: false,
        fssaiRating: null,
        isVegOnly: false,
        isSample: true,
        items: [
          { id: 'i4-2', section: 'Bar Plates & Mains', name: 'Pork Vindaloo (Serves 2)', role: 'main', isVeg: false, isAlcohol: false, serves: 2, price: 340, checkedAt: daysAgo(11), checks: 4 },
          { id: 'i4-1', section: 'Bar Plates & Mains', name: 'Gobi Manchurian + Fried Rice', role: 'main', isVeg: true, isAlcohol: false, serves: 1, price: 180, checkedAt: daysAgo(8), checks: 2 },
          { id: 'i4-3', section: 'Drinks', name: 'Pint Lager Beer', role: 'drink', isVeg: true, isAlcohol: true, serves: 1, price: 140, checkedAt: daysAgo(8), checks: 4 },
        ],
      },
      {
        id: 'sample-10',
        name: 'SAMPLE Kavlem Spice Garden',
        placeType: 'restaurant',
        area: 'Kavlem, Ponda',
        address: 'Near Shantadurga Road, Kavlem',
        lat: 15.3911,
        lng: 73.9981,
        hours: [{ open: '11:30', close: '22:30' }],
        gstRate: 5,
        alcoholTaxRate: 22,
        pricesIncludeTax: false,
        fssaiRating: '4 / 5',
        isVegOnly: false,
        isSample: true,
        items: [
          { id: 'i10-1', section: 'Goan Combos', name: 'Veg Saraswat Thali', role: 'main', isVeg: true, isAlcohol: false, serves: 1, price: 190, checkedAt: daysAgo(6), checks: 4 },
          { id: 'i10-2', section: 'Goan Combos', name: 'Chonak Fish Thali', role: 'main', isVeg: false, isAlcohol: false, serves: 1, price: 320, checkedAt: daysAgo(33), checks: 3 },
        ],
      },
      {
        id: 'sample-7',
        name: 'SAMPLE Mardol Heritage Hotel Dining',
        placeType: 'hotel_restaurant',
        area: 'Mardol, Ponda',
        address: 'Mardol Temple Road, Ponda Taluka',
        lat: 15.4368,
        lng: 73.9635,
        hours: [{ open: '07:30', close: '23:00' }],
        gstRate: 18,
        alcoholTaxRate: 22,
        pricesIncludeTax: false,
        fssaiRating: '5 / 5',
        isVegOnly: false,
        isSample: true,
        items: [
          { id: 'i7-1', section: 'Chef Mains', name: 'Malabar Paneer Curry + Appam', role: 'main', isVeg: true, isAlcohol: false, serves: 1, price: 360, checkedAt: daysAgo(19), checks: 2 },
          { id: 'i7-2', section: 'Chef Mains', name: 'Goan Prawn Curry Platter', role: 'main', isVeg: false, isAlcohol: false, serves: 1, price: 490, checkedAt: daysAgo(19), checks: 2 },
          { id: 'i7-3', section: 'Bar & Mocktails', name: 'Craft Cocktail', role: 'drink', isVeg: true, isAlcohol: true, serves: 1, price: 380, checkedAt: daysAgo(42), checks: 1 },
        ],
      },
    ],
  };

  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const fmt = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
  const fmtRange = (a, b) => (Math.round(a) === Math.round(b) ? fmt(a) : `${fmt(a)} – ${fmt(b)}`);
  const daysOld = (iso) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));

  function roadKm(lat1, lng1, lat2, lng2) {
    const r = (d) => (d * Math.PI) / 180;
    const dLat = r(lat2 - lat1);
    const dLng = r(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(dLng / 2) ** 2;
    const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(km * state.rates.roadFactor * 10) / 10;
  }

  function travelCost(km) {
    if (state.travelMode === 'walk') return { low: 0, high: 0 };
    if (state.travelMode === 'two_wheeler') {
      const c = Math.round(km * 2 * state.rates.twoWheelerPerKm);
      return { low: c, high: c };
    }
    const oneWay = Math.max(state.rates.taxiMinFare, km * state.rates.taxiPerKm);
    return { low: Math.round(oneWay * 2), high: Math.round(oneWay * 2 * state.rates.taxiHighMultiplier) };
  }

  function calcTax(food, alc, place) {
    if (place.pricesIncludeTax) return 0;
    return Math.round((food * place.gstRate) / 100 + (alc * place.alcoholTaxRate) / 100);
  }

  function isOpenNow(place) {
    const ist = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit', minute: '2-digit' });
    const [h, m] = ist.split(':').map(Number);
    const mins = h * 60 + m;
    return place.hours.some((w) => {
      const [oh, om] = w.open.split(':').map(Number);
      const [ch, cm] = w.close.split(':').map(Number);
      return mins >= oh * 60 + om && mins <= ch * 60 + cm;
    });
  }

  function estimatePlace(place) {
    const eligible = state.diet === 'veg' ? place.items.filter((i) => i.isVeg) : place.items;
    const mains = eligible.filter((i) => !i.isAlcohol && i.role === 'main');
    if (mains.length === 0 || (state.diet === 'non_veg' && !mains.some((i) => !i.isVeg))) return null;

    const sorted = [...mains].sort((a, b) => a.price / a.serves - b.price / b.serves);
    const lo = sorted[0];
    const pool = state.diet === 'non_veg' ? sorted.filter((i) => !i.isVeg) : sorted;
    const hi = pool[Math.min(pool.length - 1, Math.floor(pool.length * 0.65))] || lo;

    let foodLow = Math.ceil(state.people / lo.serves) * lo.price;
    let foodHigh = Math.max(foodLow, Math.ceil(state.people / hi.serves) * hi.price);
    let alcLow = 0;
    let alcHigh = 0;

    if (state.includeDrinks) {
      const drinks = eligible.filter((i) => i.role === 'drink').sort((a, b) => a.price - b.price);
      if (drinks.length > 0) {
        const dLo = drinks[0];
        const dHi = drinks[drinks.length - 1];
        if (dLo.isAlcohol) alcLow += dLo.price * state.people;
        else foodLow += dLo.price * state.people;
        if (dHi.isAlcohol) alcHigh += dHi.price * state.people;
        else foodHigh += dHi.price * state.people;
      }
    }

    const km = roadKm(state.origin.lat, state.origin.lng, place.lat, place.lng);
    const tr = travelCost(km);
    const taxLow = calcTax(foodLow, alcLow, place);
    const taxHigh = calcTax(foodHigh, alcHigh, place);
    const totalLow = foodLow + alcLow + taxLow + tr.low;
    const totalHigh = foodHigh + alcHigh + taxHigh + tr.high;
    const status = totalHigh <= state.budget ? 'fits' : totalLow <= state.budget ? 'tight' : 'over';

    return { place, km, foodLow: foodLow + alcLow, foodHigh: foodHigh + alcHigh, taxLow, taxHigh, travelLow: tr.low, travelHigh: tr.high, totalLow, totalHigh, status, open: isOpenNow(place) };
  }

  function buildCombos(est) {
    const p = est.place;
    const eligible = state.diet === 'veg' ? p.items.filter((i) => i.isVeg) : p.items;
    const mains = eligible.filter((i) => !i.isAlcohol && i.role === 'main').sort((a, b) => a.price / a.serves - b.price / b.serves);
    if (!mains.length) return [];
    const drinks = eligible.filter((i) => i.role === 'drink').sort((a, b) => a.price - b.price);
    const extras = eligible.filter((i) => i.role === 'starter' || i.role === 'side').sort((a, b) => a.price - b.price);

    const make = (label, entries) => {
      let f = 0, a = 0;
      entries.forEach((e) => { if (e.item.isAlcohol) a += e.item.price * e.qty; else f += e.item.price * e.qty; });
      const tax = calcTax(f, a, p);
      const totalLow = f + a + tax + est.travelLow;
      const totalHigh = f + a + tax + est.travelHigh;
      return { label, entries, food: f + a, tax, totalLow, totalHigh, fits: totalLow <= state.budget };
    };

    const combos = [];
    combos.push(make('Budget saver', [{ item: mains[0], qty: Math.ceil(state.people / mains[0].serves) }]));
    const mid = mains[Math.min(mains.length - 1, Math.ceil((mains.length - 1) / 2))];
    if (mid && mid.id !== mains[0].id) {
      combos.push(make('Balanced pick', [{ item: mid, qty: Math.ceil(state.people / mid.serves) }]));
    }
    const top = mains[mains.length - 1];
    const treat = [{ item: top, qty: Math.ceil(state.people / top.serves) }];
    if (drinks[0]) treat.push({ item: drinks[0], qty: state.people });
    else if (extras[0]) treat.push({ item: extras[0], qty: Math.ceil(state.people / extras[0].serves) });
    if (treat.length > 1 || top.id !== mains[0].id) combos.push(make('Full outing', treat));

    const fit = combos.filter((c) => c.fits);
    return fit.length ? fit.slice(0, 3) : [combos[0]];
  }

  const BOUNDS = { minLat: 15.385, maxLat: 15.444, minLng: 73.955, maxLng: 74.04 };
  function toXY(lat, lng) {
    const x = ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 560 + 20;
    const y = (1 - (lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 340 + 20;
    return { x: Math.max(24, Math.min(576, x)), y: Math.max(24, Math.min(356, y)) };
  }
  function fromXY(x, y) {
    const lng = BOUNDS.minLng + ((x - 20) / 560) * (BOUNDS.maxLng - BOUNDS.minLng);
    const lat = BOUNDS.minLat + (1 - (y - 20) / 340) * (BOUNDS.maxLat - BOUNDS.minLat);
    return { lat: Number(lat.toFixed(4)), lng: Number(lng.toFixed(4)) };
  }

  function badgeHtml(status) {
    if (status === 'fits') return '<span class="status-badge status-fits">✓ Fits budget</span>';
    if (status === 'tight') return '<span class="status-badge status-tight">~ Tight fit</span>';
    return '<span class="status-badge status-over">✕ Over budget</span>';
  }

  function renderTop() {
    const pendingCount = state.submissions.filter((s) => s.status === 'pending').length;
    const hasSample = state.places.some((p) => p.isSample);
    return `
      <header class="topbar">
        <div class="container topbar-inner">
          <button class="brand-btn" data-view="search">
            <span class="brand-name">jsr</span>
            <span class="area-pill">Ponda, Goa</span>
          </button>
          <div class="role-nav">
            <button class="role-btn ${state.role === 'guest' ? 'active' : ''}" data-role="guest">Guest</button>
            <button class="role-btn ${state.role === 'user' ? 'active' : ''}" data-role="user">Contributor (${state.points} pts)</button>
            <button class="role-btn ${state.role === 'admin' ? 'active' : ''}" data-role="admin">Admin${pendingCount ? ` (${pendingCount})` : ''}</button>
          </div>
        </div>
      </header>
      ${hasSample ? `
        <div class="sample-banner">
          <div class="container">Showing clearly marked SAMPLE places in Ponda for testing. Switch roles above to test contributor reports &amp; Admin approval.</div>
        </div>
      ` : ''}
    `;
  }

  function renderSearch() {
    const pt = toXY(state.origin.lat, state.origin.lng);
    return `
      <main class="page-pad container narrow stack-md">
        <p class="pitch">See what going out will really cost, before you go.</p>
        <section class="card stack-md">
          <div>
            <h1 style="margin:0 0 4px;font-size:1.35rem;">Plan your outing</h1>
            <p class="helper">Dine-in prices + tax + travel both ways. No surprises.</p>
          </div>
          ${state.error ? `<div class="notice-err">${esc(state.error)}</div>` : ''}

          <div class="grid-2">
            <div>
              <label class="field-label" for="budget-input">Total budget for everyone (₹)</label>
              <div class="budget-wrap">
                <span class="rupee">₹</span>
                <input id="budget-input" class="budget-input" type="number" min="50" step="50" value="${state.budget}" />
              </div>
              <div class="chip-row">
                ${[300, 500, 800, 1200, 2000].map((v) => `<button type="button" class="chip-btn ${state.budget === v ? 'active' : ''}" data-preset="${v}">₹${v}</button>`).join('')}
              </div>
            </div>

            <div>
              <span class="field-label">How many people?</span>
              <div class="stepper">
                <button type="button" class="step-btn" id="p-minus">−</button>
                <strong style="font-size:1.2rem;">${state.people} ${state.people === 1 ? 'person' : 'people'}</strong>
                <button type="button" class="step-btn" id="p-plus">+</button>
              </div>
            </div>
          </div>

          <div class="grid-2">
            <div>
              <span class="field-label">Food preference</span>
              <div class="seg-3">
                ${[['any', 'Veg & Non-veg'], ['veg', 'Veg only'], ['non_veg', 'Non-veg']].map(([k, l]) => `<button type="button" class="seg-btn ${state.diet === k ? 'active' : ''}" data-diet="${k}">${l}</button>`).join('')}
              </div>
            </div>
            <div>
              <span class="field-label">How are you going?</span>
              <div class="seg-3">
                ${[['walk', 'Walk'], ['two_wheeler', '2-wheeler'], ['taxi', 'Taxi']].map(([k, l]) => `<button type="button" class="seg-btn ${state.travelMode === k ? 'active' : ''}" data-travel="${k}">${l}</button>`).join('')}
              </div>
            </div>
          </div>

          <label class="check-row">
            <input type="checkbox" id="drinks-cb" ${state.includeDrinks ? 'checked' : ''} />
            <span>Include 1 drink per person at bars &amp; cafes</span>
          </label>

          <div class="stack-sm">
            <span class="field-label" style="margin-bottom:0;">Starting from: <span style="color:var(--accent);">${esc(state.origin.label)}</span></span>
            <div class="loc-actions">
              <button type="button" class="btn-secondary" id="btn-gps">Use my location</button>
              <button type="button" class="btn-secondary" id="btn-map-pick">Pick on Ponda map</button>
            </div>
            <div class="chip-scroll">
              ${LANDMARKS.map((l) => `<button type="button" class="chip-btn ${state.origin.label === l.label ? 'active' : ''}" data-lm="${l.id}">${l.label}</button>`).join('')}
            </div>
            ${state.showOriginMap ? `
              <div class="svg-map-box" style="padding:10px;">
                <p class="helper" style="margin-bottom:8px;">Tap anywhere on the Ponda map to place your starting pin:</p>
                <svg id="origin-svg" viewBox="0 0 600 380">
                  <path d="M 40 310 Q 260 220 560 110" fill="none" stroke="#cfc7b4" stroke-width="6" />
                  <path d="M 110 40 Q 290 190 480 340" fill="none" stroke="#cfc7b4" stroke-width="4" />
                  ${LANDMARKS.map((lm) => {
                    const p = toXY(lm.lat, lm.lng);
                    return `<circle cx="${p.x}" cy="${p.y}" r="5" fill="#4b5563" /><text x="${p.x + 8}" y="${p.y + 4}" font-size="12" fill="#4b5563">${lm.label}</text>`;
                  }).join('')}
                  <circle cx="${pt.x}" cy="${pt.y}" r="9" fill="#0d5c55" stroke="#ffffff" stroke-width="3" />
                </svg>
              </div>
            ` : ''}
          </div>

          <button type="button" class="btn-primary" id="btn-go">See where I can go →</button>
        </section>
      </main>
    `;
  }

  function renderCard(est) {
    const p = est.place;
    const gmMode = state.travelMode === 'walk' ? 'walking' : 'driving';
    return `
      <article class="place-card">
        <div class="row-between" style="align-items:flex-start;">
          <div>
            <h2 class="place-title">${esc(p.name)}</h2>
            <div class="helper">${p.isSample ? '<span class="sample-tag">SAMPLE</span> ' : ''}${TYPE_LABELS[p.placeType]} • ${esc(p.area)}</div>
          </div>
          ${badgeHtml(est.status)}
        </div>
        <div class="cost-hero">
          <span class="mini-label" style="text-transform:uppercase;">Est. total outing</span>
          <span class="cost-amount">${fmtRange(est.totalLow, est.totalHigh)}</span>
        </div>
        <div class="mini-3">
          <div class="mini-box"><span class="mini-label">Food</span><strong>${fmtRange(est.foodLow, est.foodHigh)}</strong></div>
          <div class="mini-box"><span class="mini-label">Tax</span><strong>${p.pricesIncludeTax ? 'incl.' : fmtRange(est.taxLow, est.taxHigh)}</strong></div>
          <div class="mini-box"><span class="mini-label">Travel 2-way</span><strong>${state.travelMode === 'walk' ? '₹0' : fmtRange(est.travelLow, est.travelHigh)}</strong></div>
        </div>
        <div class="helper">~${est.km.toFixed(1)} km each way (est.) • ${est.open ? 'Open now' : 'Closed now'}</div>
        <div class="card-actions">
          <button type="button" class="btn-primary" style="min-height:46px;font-size:0.95rem;" data-open="${p.id}">Menu &amp; breakdown</button>
          <a class="btn-secondary" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=${gmMode}" target="_blank" rel="noopener noreferrer">Directions</a>
        </div>
      </article>
    `;
  }

  function renderResults() {
    const all = state.places.map(estimatePlace).filter(Boolean).sort((a, b) => a.totalLow - b.totalLow);
    const filtered = all.filter((est) => {
      if (state.filterType !== 'all' && est.place.placeType !== state.filterType) return false;
      if (state.filterVegOnly && !est.place.isVegOnly && !est.place.items.some((i) => i.isVeg && i.role === 'main')) return false;
      if (state.filterOpenNow && !est.open) return false;
      return true;
    });
    const anyFits = filtered.some((e) => e.status !== 'over');
    const cheapest = filtered[0] || all[0];
    const originPt = toXY(state.origin.lat, state.origin.lng);
    const selectedPin = filtered.find((e) => e.place.id === state.mapPinId) || null;

    return `
      <section class="results-header">
        <div class="container">
          <div class="row-between">
            <div>
              <strong>${fmt(state.budget)} • ${state.people} ${state.people === 1 ? 'person' : 'people'} • ${state.travelMode === 'walk' ? 'Walk' : state.travelMode === 'two_wheeler' ? '2-wheeler' : 'Taxi'}</strong>
              <div class="helper">From: ${esc(state.origin.label)}</div>
            </div>
            <button type="button" class="btn-secondary" data-view="search">Edit</button>
          </div>
          <div class="results-controls">
            <div class="view-tabs">
              <button type="button" class="chip-btn ${state.resultsTab === 'list' ? 'active' : ''}" data-rtab="list">List</button>
              <button type="button" class="chip-btn ${state.resultsTab === 'map' ? 'active' : ''}" data-rtab="map">Map</button>
            </div>
            <div class="chip-scroll">
              <button type="button" class="chip-btn ${state.filterVegOnly ? 'active' : ''}" id="f-veg">Veg only</button>
              <button type="button" class="chip-btn ${state.filterOpenNow ? 'active' : ''}" id="f-open">Open now</button>
              <button type="button" class="chip-btn ${state.includeDrinks ? 'active' : ''}" id="f-drinks">Include drinks</button>
              <button type="button" class="chip-btn ${state.filterType === 'all' ? 'active' : ''}" data-ftype="all">All types</button>
              ${Object.entries(TYPE_LABELS).map(([k, l]) => `<button type="button" class="chip-btn ${state.filterType === k ? 'active' : ''}" data-ftype="${k}">${l}</button>`).join('')}
            </div>
          </div>
        </div>
      </section>

      <main class="page-pad container stack-md">
        ${filtered.length === 0 ? `
          <div class="card" style="text-align:center;">
            <strong>No places match those filters</strong>
            <p class="helper" style="margin:8px 0 12px;">Try turning off filters or picking "All types".</p>
            <button type="button" class="btn-secondary" id="reset-filters">Reset filters</button>
          </div>
        ` : `
          <p class="helper" style="font-weight:700;">${filtered.length} places sorted by total cost</p>
          ${!anyFits && cheapest ? `
            <div class="card" style="background:var(--tight-bg);border-color:var(--tight-border);color:var(--tight-ink);">
              <strong>Nothing fits this budget right now</strong>
              <p style="margin:6px 0;">Closest cheaper option: <strong>${esc(cheapest.place.name)}</strong> (needs about ${fmt(Math.max(1, cheapest.totalLow - state.budget))} more).</p>
              ${state.travelMode === 'taxi' ? '<p style="margin:0;font-weight:700;">Tip: Going by walk or 2-wheeler saves taxi round-trip costs.</p>' : ''}
            </div>
          ` : ''}

          ${state.resultsTab === 'map' ? `
            <div class="stack-sm">
              <p class="helper">Tap any pin on the Ponda map to preview cost and open the full menu.</p>
              <div class="svg-map-box">
                <svg viewBox="0 0 600 380">
                  <path d="M 40 310 Q 260 220 560 110" fill="none" stroke="#cfc7b4" stroke-width="6" />
                  <path d="M 110 40 Q 290 190 480 340" fill="none" stroke="#cfc7b4" stroke-width="4" />
                  <circle cx="${originPt.x}" cy="${originPt.y}" r="8" fill="#111827" stroke="#ffffff" stroke-width="3" />
                  <text x="${originPt.x + 11}" y="${originPt.y + 4}" font-size="12" font-weight="bold" fill="#111827">You</text>
                  ${filtered.map((est) => {
                    const pt = toXY(est.place.lat, est.place.lng);
                    const stroke = est.status === 'fits' ? '#15803d' : est.status === 'tight' ? '#b45309' : '#dc2626';
                    const fill = est.status === 'fits' ? '#ecfdf3' : est.status === 'tight' ? '#fef9c3' : '#fef2f2';
                    const pre = est.status === 'fits' ? '✓' : est.status === 'tight' ? '~' : '✕';
                    return `<g data-pin="${est.place.id}" style="cursor:pointer;"><rect x="${pt.x - 38}" y="${pt.y - 14}" width="76" height="26" rx="13" fill="${fill}" stroke="${stroke}" stroke-width="2.5" /><text x="${pt.x}" y="${pt.y + 3}" text-anchor="middle" font-size="12" font-weight="bold" fill="${stroke}">${pre} ${fmt(est.totalLow)}</text></g>`;
                  }).join('')}
                </svg>
              </div>
              ${selectedPin ? renderCard(selectedPin) : ''}
            </div>
          ` : `
            <div class="results-grid">${filtered.map(renderCard).join('')}</div>
          `}
        `}
      </main>
    `;
  }

  function renderPlace() {
    const place = state.places.find((p) => p.id === state.placeId);
    if (!place) return '';
    const est = estimatePlace(place) || { place, km: 0, foodLow: 0, foodHigh: 0, taxLow: 0, taxHigh: 0, travelLow: 0, travelHigh: 0, totalLow: 0, totalHigh: 0, status: 'over' };
    const combos = buildCombos(est);
    const sections = [...new Set(place.items.map((i) => i.section))];
    const gmMode = state.travelMode === 'walk' ? 'walking' : 'driving';

    return `
      <main class="page-pad container narrow stack-md">
        <button type="button" class="btn-secondary" style="align-self:flex-start;" data-view="results">← Back to results</button>
        ${state.notice ? `<div class="notice-ok">${esc(state.notice)}</div>` : ''}

        <section class="card stack-sm">
          <div class="row-between" style="align-items:flex-start;">
            <div>
              <h1 class="place-title" style="font-size:1.35rem;">${esc(place.name)}</h1>
              <div class="helper">${TYPE_LABELS[place.placeType]} • ${esc(place.area)} • ${esc(place.address)}</div>
            </div>
            ${badgeHtml(est.status)}
          </div>
          <div class="cost-hero">
            <span class="mini-label" style="text-transform:uppercase;">Est. total outing</span>
            <span class="cost-amount">${fmtRange(est.totalLow, est.totalHigh)}</span>
          </div>
          <div class="mini-3">
            <div class="mini-box"><span class="mini-label">Food</span><strong>${fmtRange(est.foodLow, est.foodHigh)}</strong></div>
            <div class="mini-box"><span class="mini-label">Tax</span><strong>${place.pricesIncludeTax ? 'incl.' : fmtRange(est.taxLow, est.taxHigh)}</strong></div>
            <div class="mini-box"><span class="mini-label">Travel (2-way)</span><strong>${state.travelMode === 'walk' ? '₹0' : fmtRange(est.travelLow, est.travelHigh)}</strong></div>
          </div>
          <p class="helper">${place.pricesIncludeTax ? 'Menu prices already include tax' : `Extra tax: ${place.gstRate}% GST on food, ${place.alcoholTaxRate}% on alcohol`} • No automatic service charge added (voluntary in India).</p>
          <div class="mini-box row-between"><span><strong>FSSAI hygiene rating</strong></span><strong>${esc(place.fssaiRating || 'Not available')}</strong></div>
          <a class="btn-primary" href="https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}&travelmode=${gmMode}" target="_blank" rel="noopener noreferrer">Open Directions in Google Maps</a>
        </section>

        <section class="card stack-sm">
          <h2 style="margin:0;font-size:1.15rem;">Suggested meals for your budget</h2>
          ${combos.map((c) => `
            <div class="mini-box" style="padding:12px;">
              <div class="row-between"><strong>${c.label}</strong><strong style="font-size:1.1rem;color:${c.fits ? 'var(--fits-ink)' : 'var(--over-ink)'};">${fmtRange(c.totalLow, c.totalHigh)}</strong></div>
              <ul style="margin:6px 0;padding-left:18px;">${c.entries.map((e) => `<li>${e.qty} × ${esc(e.item.name)} (${fmt(e.item.price)})</li>`).join('')}</ul>
              <div class="helper">Food ${fmt(c.food)} + Tax ${place.pricesIncludeTax ? 'incl.' : fmt(c.tax)} + Travel ${fmtRange(est.travelLow, est.travelHigh)}</div>
            </div>
          `).join('')}
        </section>

        <section class="card stack-sm">
          <div class="row-between">
            <h2 style="margin:0;font-size:1.15rem;">Full dine-in menu</h2>
            ${state.role === 'guest' ? '<span class="helper">Switch to <strong>Contributor</strong> in top bar to report prices.</span>' : ''}
          </div>
          ${sections.map((sec) => `
            <div class="stack-sm">
              <h3 style="margin:4px 0 0;color:var(--accent);font-size:1rem;">${esc(sec)}</h3>
              ${place.items.filter((i) => i.section === sec).map((item) => {
                const age = daysOld(item.checkedAt);
                const stale = age > 30;
                return `
                  <div class="menu-item ${stale ? 'stale' : ''}">
                    <div class="row-between">
                      <div>
                        <strong>${esc(item.name)}</strong>
                        <div class="helper">${item.isVeg ? 'Veg' : 'Non-veg'}${item.isAlcohol ? ' • Alcohol' : ''} • Serves ${item.serves}</div>
                      </div>
                      <strong style="font-size:1.15rem;">${fmt(item.price)}</strong>
                    </div>
                    <div class="helper" style="margin-top:4px;">Checked ${age === 0 ? 'today' : `${age} days ago`} by ${item.checks} people${stale ? ' • <strong style="color:var(--tight-ink);">Over 30 days old — please confirm</strong>' : ''}</div>
                    ${state.role !== 'guest' ? `
                      <div class="chip-row">
                        <button type="button" class="chip-btn" style="min-height:36px;" data-confirm="${item.id}">✓ Confirm price</button>
                        <button type="button" class="chip-btn" style="min-height:36px;" data-report="${item.id}">✎ Report change</button>
                      </div>
                    ` : ''}
                    ${state.reportItemId === item.id ? `
                      <div class="stack-sm" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border);">
                        <input id="rep-price" class="text-input" type="number" value="${esc(state.reportPrice)}" placeholder="New price (₹)" />
                        <input id="rep-note" class="text-input" type="text" value="${esc(state.reportNote)}" placeholder="Optional note" />
                        <div class="loc-actions">
                          <button type="button" class="btn-secondary" id="rep-cancel">Cancel</button>
                          <button type="button" class="btn-primary" style="min-height:44px;font-size:0.95rem;" id="rep-send">Submit for approval</button>
                        </div>
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          `).join('')}
        </section>
      </main>
    `;
  }

  function renderAdmin() {
    if (state.role !== 'admin') {
      return `
        <main class="page-pad container narrow">
          <div class="card" style="text-align:center;">
            <strong>Only admins can publish or edit prices.</strong>
            <div style="margin-top:12px;"><button type="button" class="btn-primary" style="max-width:260px;" data-role="admin">Switch to Admin</button></div>
          </div>
        </main>
      `;
    }
    const pending = state.submissions.filter((s) => s.status === 'pending');
    return `
      <main class="page-pad container narrow stack-md">
        <div class="row-between">
          <h1 style="margin:0;font-size:1.35rem;">Admin Panel</h1>
          <div class="chip-row" style="margin:0;">
            <button type="button" class="chip-btn ${state.adminTab === 'queue' ? 'active' : ''}" data-atab="queue">Approval queue (${pending.length})</button>
            <button type="button" class="chip-btn ${state.adminTab === 'rates' ? 'active' : ''}" data-atab="rates">Travel rates</button>
            <button type="button" class="chip-btn ${state.adminTab === 'csv' ? 'active' : ''}" data-atab="csv">CSV &amp; sample</button>
          </div>
        </div>
        ${state.notice ? `<div class="notice-ok">${esc(state.notice)}</div>` : ''}

        ${state.adminTab === 'queue' ? `
          <section class="card stack-sm">
            <h2 style="margin:0;font-size:1.1rem;">Pending updates</h2>
            ${pending.length === 0 ? '<p class="helper">No pending submissions. Switch to Contributor on a Place page to test confirming/reporting a price.</p>' : pending.map((s) => `
              <div class="mini-box stack-sm" style="padding:12px;">
                <strong>${esc(s.placeName)} — ${esc(s.itemName)}</strong>
                <div>Type: ${s.type} • Proposed: <strong>${fmt(s.price)}</strong>${s.note ? ` • "${esc(s.note)}"` : ''}</div>
                <div class="loc-actions">
                  <button type="button" class="btn-primary" style="min-height:42px;font-size:0.9rem;" data-approve="${s.id}">Approve</button>
                  <button type="button" class="btn-secondary" data-reject="${s.id}">Reject</button>
                </div>
              </div>
            `).join('')}
          </section>
        ` : state.adminTab === 'rates' ? `
          <section class="card stack-sm">
            <h2 style="margin:0;font-size:1.1rem;">Editable Goa travel rates</h2>
            <label class="field-label">Two-wheeler ₹/km <input id="r-2w" class="text-input" type="number" step="0.5" value="${state.rates.twoWheelerPerKm}" /></label>
            <label class="field-label">Taxi min fare (each way ₹) <input id="r-min" class="text-input" type="number" value="${state.rates.taxiMinFare}" /></label>
            <label class="field-label">Taxi ₹/km <input id="r-km" class="text-input" type="number" value="${state.rates.taxiPerKm}" /></label>
            <label class="field-label">Taxi high multiplier <input id="r-mult" class="text-input" type="number" step="0.05" value="${state.rates.taxiHighMultiplier}" /></label>
            <button type="button" class="btn-primary" id="save-rates">Save rates</button>
          </section>
        ` : `
          <section class="card stack-sm">
            <h2 style="margin:0;font-size:1.1rem;">CSV export &amp; sample cleanup</h2>
            <button type="button" class="btn-primary" id="export-csv">Download places &amp; menus CSV</button>
            <button type="button" class="btn-secondary" style="border-color:#dc2626;color:#991b1b;" id="del-sample">Delete all SAMPLE places</button>
          </section>
        `}
      </main>
    `;
  }

  function render() {
    let body = '';
    if (state.view === 'search') body = renderSearch();
    else if (state.view === 'results') body = renderResults();
    else if (state.view === 'place') body = renderPlace();
    else if (state.view === 'admin') body = renderAdmin();
    document.getElementById('app').innerHTML = renderTop() + body;
    bind();
  }

  function bind() {
    document.querySelectorAll('[data-view]').forEach((el) =>
      el.addEventListener('click', () => {
        state.view = el.getAttribute('data-view');
        state.notice = null;
        render();
      }),
    );
    document.querySelectorAll('[data-role]').forEach((el) =>
      el.addEventListener('click', () => {
        state.role = el.getAttribute('data-role');
        state.notice = null;
        if (state.role === 'admin') state.view = 'admin';
        else if (state.view === 'admin') state.view = 'search';
        render();
      }),
    );
    const bIn = document.getElementById('budget-input');
    if (bIn) bIn.addEventListener('input', (e) => { state.budget = Number(e.target.value) || 0; state.error = null; });
    document.querySelectorAll('[data-preset]').forEach((el) =>
      el.addEventListener('click', () => { state.budget = Number(el.getAttribute('data-preset')); state.error = null; render(); }),
    );
    const pm = document.getElementById('p-minus');
    const pp = document.getElementById('p-plus');
    if (pm) pm.addEventListener('click', () => { state.people = Math.max(1, state.people - 1); render(); });
    if (pp) pp.addEventListener('click', () => { state.people = Math.min(20, state.people + 1); render(); });
    document.querySelectorAll('[data-diet]').forEach((el) =>
      el.addEventListener('click', () => { state.diet = el.getAttribute('data-diet'); render(); }),
    );
    document.querySelectorAll('[data-travel]').forEach((el) =>
      el.addEventListener('click', () => { state.travelMode = el.getAttribute('data-travel'); render(); }),
    );
    const dcb = document.getElementById('drinks-cb');
    if (dcb) dcb.addEventListener('change', (e) => { state.includeDrinks = e.target.checked; render(); });
    const bgps = document.getElementById('btn-gps');
    if (bgps) {
      bgps.addEventListener('click', () => {
        if (!('geolocation' in navigator)) { state.error = 'Location unavailable here. Pick a spot on the map below.'; render(); return; }
        navigator.geolocation.getCurrentPosition(
          (pos) => { state.origin = { label: 'Your current location', lat: pos.coords.latitude, lng: pos.coords.longitude, source: 'gps' }; state.error = null; render(); },
          () => { state.error = 'Location permission denied. Pick a spot on the Ponda map or choose a landmark.'; render(); },
          { timeout: 6000 },
        );
      });
    }
    const bmp = document.getElementById('btn-map-pick');
    if (bmp) bmp.addEventListener('click', () => { state.showOriginMap = !state.showOriginMap; render(); });
    document.querySelectorAll('[data-lm]').forEach((el) =>
      el.addEventListener('click', () => {
        const lm = LANDMARKS.find((l) => l.id === el.getAttribute('data-lm'));
        if (lm) { state.origin = { ...lm, source: 'map_pick' }; state.error = null; render(); }
      }),
    );
    const osvg = document.getElementById('origin-svg');
    if (osvg) {
      osvg.addEventListener('click', (e) => {
        const rect = osvg.getBoundingClientRect();
        const coords = fromXY(((e.clientX - rect.left) / rect.width) * 600, ((e.clientY - rect.top) / rect.height) * 380);
        state.origin = { label: `Map pin (${coords.lat}, ${coords.lng})`, ...coords, source: 'map_pick' };
        render();
      });
    }
    const bgo = document.getElementById('btn-go');
    if (bgo) {
      bgo.addEventListener('click', () => {
        if (!Number.isFinite(state.budget) || state.budget < 50) { state.error = 'Enter a budget of at least ₹50.'; render(); return; }
        state.error = null;
        state.view = 'results';
        state.mapPinId = null;
        render();
      });
    }
    document.querySelectorAll('[data-rtab]').forEach((el) =>
      el.addEventListener('click', () => { state.resultsTab = el.getAttribute('data-rtab'); render(); }),
    );
    document.querySelectorAll('[data-ftype]').forEach((el) =>
      el.addEventListener('click', () => { state.filterType = el.getAttribute('data-ftype'); render(); }),
    );
    const fv = document.getElementById('f-veg');
    const fo = document.getElementById('f-open');
    const fd = document.getElementById('f-drinks');
    const rf = document.getElementById('reset-filters');
    if (fv) fv.addEventListener('click', () => { state.filterVegOnly = !state.filterVegOnly; render(); });
    if (fo) fo.addEventListener('click', () => { state.filterOpenNow = !state.filterOpenNow; render(); });
    if (fd) fd.addEventListener('click', () => { state.includeDrinks = !state.includeDrinks; render(); });
    if (rf) rf.addEventListener('click', () => { state.filterType = 'all'; state.filterVegOnly = false; state.filterOpenNow = false; render(); });
    document.querySelectorAll('[data-pin]').forEach((el) =>
      el.addEventListener('click', () => { state.mapPinId = el.getAttribute('data-pin'); render(); }),
    );
    document.querySelectorAll('[data-open]').forEach((el) =>
      el.addEventListener('click', () => { state.placeId = el.getAttribute('data-open'); state.view = 'place'; state.notice = null; state.reportItemId = null; render(); }),
    );
    document.querySelectorAll('[data-confirm]').forEach((el) =>
      el.addEventListener('click', () => {
        const place = state.places.find((p) => p.id === state.placeId);
        const item = place && place.items.find((i) => i.id === el.getAttribute('data-confirm'));
        if (!item) return;
        state.submissions.unshift({ id: `s-${Date.now()}`, placeId: place.id, placeName: place.name, itemId: item.id, itemName: item.name, type: 'confirm', price: item.price, note: '', status: 'pending' });
        state.notice = 'Sent for Admin approval (+5 pts when approved).';
        render();
      }),
    );
    document.querySelectorAll('[data-report]').forEach((el) =>
      el.addEventListener('click', () => {
        const place = state.places.find((p) => p.id === state.placeId);
        const item = place && place.items.find((i) => i.id === el.getAttribute('data-report'));
        state.reportItemId = item.id;
        state.reportPrice = String(item.price);
        state.reportNote = '';
        render();
      }),
    );
    const rc = document.getElementById('rep-cancel');
    const rs = document.getElementById('rep-send');
    if (rc) rc.addEventListener('click', () => { state.reportItemId = null; render(); });
    if (rs) {
      rs.addEventListener('click', () => {
        const place = state.places.find((p) => p.id === state.placeId);
        const item = place && place.items.find((i) => i.id === state.reportItemId);
        const pVal = Number(document.getElementById('rep-price').value);
        const note = document.getElementById('rep-note').value || '';
        if (!item || !Number.isFinite(pVal) || pVal < 0) return;
        state.submissions.unshift({ id: `s-${Date.now()}`, placeId: place.id, placeName: place.name, itemId: item.id, itemName: item.name, type: 'change', price: Math.round(pVal), note, status: 'pending' });
        state.reportItemId = null;
        state.notice = 'Price change sent for Admin approval (+10 pts when approved).';
        render();
      });
    }
    document.querySelectorAll('[data-atab]').forEach((el) =>
      el.addEventListener('click', () => { state.adminTab = el.getAttribute('data-atab'); render(); }),
    );
    document.querySelectorAll('[data-approve]').forEach((el) =>
      el.addEventListener('click', () => {
        const s = state.submissions.find((x) => x.id === el.getAttribute('data-approve'));
        if (!s) return;
        s.status = 'approved';
        const pl = state.places.find((p) => p.id === s.placeId);
        const it = pl && pl.items.find((i) => i.id === s.itemId);
        if (it) { it.price = s.price; it.checkedAt = new Date().toISOString(); it.checks += 1; }
        state.points += s.type === 'change' ? 10 : 5;
        state.notice = 'Approved! Price updated and points awarded.';
        render();
      }),
    );
    document.querySelectorAll('[data-reject]').forEach((el) =>
      el.addEventListener('click', () => {
        const s = state.submissions.find((x) => x.id === el.getAttribute('data-reject'));
        if (s) s.status = 'rejected';
        state.notice = 'Submission rejected.';
        render();
      }),
    );
    const sr = document.getElementById('save-rates');
    if (sr) {
      sr.addEventListener('click', () => {
        state.rates.twoWheelerPerKm = Number(document.getElementById('r-2w').value) || 2.5;
        state.rates.taxiMinFare = Number(document.getElementById('r-min').value) || 150;
        state.rates.taxiPerKm = Number(document.getElementById('r-km').value) || 25;
        state.rates.taxiHighMultiplier = Number(document.getElementById('r-mult').value) || 1.25;
        state.notice = 'Travel rates updated.';
        render();
      });
    }
    const ec = document.getElementById('export-csv');
    if (ec) {
      ec.addEventListener('click', () => {
        const lines = ['place,type,area,dish,price,veg'];
        state.places.forEach((p) => p.items.forEach((i) => lines.push(`"${p.name}",${p.placeType},"${p.area}","${i.name}",${i.price},${i.isVeg}`)));
        const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'jsr-ponda.csv';
        a.click();
      });
    }
    const ds = document.getElementById('del-sample');
    if (ds) {
      ds.addEventListener('click', () => {
        state.places = state.places.filter((p) => !p.isSample);
        state.notice = 'All SAMPLE places removed.';
        render();
      });
    }
  }

  render();
})();
