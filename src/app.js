import './styles/main.css';
import {
  DRAPE_FINISHES,
  MODEL_FILTERS,
  RAIL_FILTERS,
  RAIL_SAREES,
  SAREE_MODELS,
  formatINR,
  getSareeById,
} from './data/catalog.js';

const STORAGE_CART_KEY = 'fashionview_saree_cart_v4';
const STORAGE_RECEIPT_KEY = 'fashionview_saree_receipt_v4';
const STORAGE_USER_KEY = 'fashionview_user_v1';

const state = {
  activeModelFilter: 'all',
  activeRunwayAnim: 'ramp',
  activeRailFilter: 'all',
  focusedModelId: null,
  activeHotspotIdx: 0,
  selectedFinishIndex: 0,
  paymentMethod: 'UPI',
  cart: loadJSON(STORAGE_CART_KEY, []),
  lastReceipt: loadJSON(STORAGE_RECEIPT_KEY, null),
  user: loadJSON(STORAGE_USER_KEY, null),
};

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveCart() {
  try {
    localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(state.cart));
  } catch {}
}

/* =====================================================
   OPENING CURTAIN ENTRANCE
   ===================================================== */
function initCurtainEntrance() {
  const curtain = document.getElementById('curtain-entrance');
  const openBtn = document.getElementById('curtain-open-btn');
  const logoBtn = document.getElementById('logo-btn');
  const jumpCurtainBtn = document.querySelector('[data-jump="curtain"]');
  let autoTimer = null;

  function openCurtain() {
    if (autoTimer) clearTimeout(autoTimer);
    curtain.classList.add('is-opening');
    setTimeout(() => {
      curtain.classList.add('is-hidden');
    }, 1100);
  }

  function replayCurtain() {
    if (autoTimer) clearTimeout(autoTimer);
    curtain.classList.remove('is-hidden', 'is-opening');
    autoTimer = setTimeout(openCurtain, 1750);
  }

  openBtn.addEventListener('click', openCurtain);
  curtain.addEventListener('wheel', () => openCurtain(), { passive: true, once: true });
  logoBtn.addEventListener('click', replayCurtain);
  if (jumpCurtainBtn) jumpCurtainBtn.addEventListener('click', replayCurtain);

  autoTimer = setTimeout(openCurtain, 1600);
}

/* =====================================================
   CLOTH-PHYSICS FLOATING NAVBAR
   ===================================================== */
function initClothPhysicsNavbar() {
  const navWrap = document.getElementById('floating-nav-wrap');
  const scroller = document.getElementById('page-scroll');
  let lastScroll = 0;
  let decayTimer = null;

  scroller.addEventListener(
    'scroll',
    () => {
      const y = scroller.scrollTop;
      const delta = Math.max(-24, Math.min(24, y - lastScroll));
      lastScroll = y;

      navWrap.style.setProperty('--cloth-skew', (-delta * 0.14).toFixed(2) + 'deg');
      navWrap.style.setProperty('--cloth-rx', (delta * 0.25).toFixed(2) + 'deg');

      clearTimeout(decayTimer);
      decayTimer = setTimeout(() => {
        navWrap.style.setProperty('--cloth-skew', '0deg');
        navWrap.style.setProperty('--cloth-rx', '0deg');
      }, 110);

      const railSection = document.getElementById('section-rail');
      const inRail = railSection && y + 240 >= railSection.offsetTop;
      document.querySelectorAll('.nav-link-pill').forEach((btn) => {
        if (btn.dataset.jump === 'runway') btn.classList.toggle('is-gold', !inRail);
        else if (btn.dataset.jump === 'rail') btn.classList.toggle('is-gold', inRail);
        else btn.classList.remove('is-gold');
      });
    },
    { passive: true }
  );

  navWrap.addEventListener('pointermove', (e) => {
    const r = navWrap.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    navWrap.style.setProperty('--cloth-ry', (nx * 3.5).toFixed(2) + 'deg');
  });
  navWrap.addEventListener('pointerleave', () => {
    navWrap.style.setProperty('--cloth-ry', '0deg');
  });

  document.querySelectorAll('[data-jump="runway"], [data-jump="rail"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.jump;
      const curtain = document.getElementById('curtain-entrance');
      if (curtain && !curtain.classList.contains('is-hidden')) {
        curtain.classList.add('is-opening');
        setTimeout(() => curtain.classList.add('is-hidden'), 900);
      }
      const sec = document.getElementById(`section-${target}`);
      if (sec) scroller.scrollTo({ top: Math.max(0, sec.offsetTop - 76), behavior: 'smooth' });
    });
  });
}

/* Smooth horizontal click-and-drag scrolling without native ghost image dragging */
function enableHorizontalDragScroll(scroller, onInteractChange) {
  let isDown = false;
  let startX = 0;
  let scrollStart = 0;
  let dragged = false;

  scroller.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    isDown = true;
    dragged = false;
    startX = e.clientX;
    scrollStart = scroller.scrollLeft;
    scroller.classList.add('is-dragging');
    if (onInteractChange) onInteractChange(true);
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDown) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 6) dragged = true;
    if (dragged) scroller.scrollLeft = scrollStart - dx * 1.15;
  });

  const endDrag = () => {
    if (!isDown) return;
    isDown = false;
    scroller.classList.remove('is-dragging');
    if (onInteractChange) onInteractChange(false);
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  scroller.addEventListener(
    'click',
    (e) => {
      if (dragged) {
        e.preventDefault();
        e.stopPropagation();
        dragged = false;
      }
    },
    true
  );

  scroller.addEventListener('dragstart', (e) => e.preventDefault());
}

function attachTilt(el, maxDeg = 7) {
  el.addEventListener('pointermove', (e) => {
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    el.style.setProperty('--tilt-x', (nx * maxDeg).toFixed(2));
  });
  el.addEventListener('pointerleave', () => {
    el.style.setProperty('--tilt-x', '0');
  });
}

/* =====================================================
   FLY-TO-BAG PURE CUTOUT ANIMATION + MINI TOAST
   ===================================================== */
let toastTimer = null;

function flyToBagAnimation(sourceEl, saree, finishLabel) {
  addToCart(saree.id, finishLabel);

  const bagBtn = document.getElementById('bag-trigger');
  const bagRect = bagBtn.getBoundingClientRect();
  const srcRect = sourceEl
    ? sourceEl.getBoundingClientRect()
    : { left: window.innerWidth / 2 - 40, top: window.innerHeight / 2 - 60, width: 80, height: 110 };

  const clone = document.createElement('img');
  clone.src = saree.image;
  clone.alt = '';
  clone.className = 'fly-saree-clone';
  clone.style.left = `${srcRect.left}px`;
  clone.style.top = `${srcRect.top}px`;
  clone.style.width = `${Math.min(130, Math.max(70, srcRect.width * 0.72))}px`;
  clone.style.height = `${Math.min(180, Math.max(95, srcRect.height * 0.72))}px`;
  document.body.appendChild(clone);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      clone.style.left = `${bagRect.left + bagRect.width / 2 - 14}px`;
      clone.style.top = `${bagRect.top + bagRect.height / 2 - 14}px`;
      clone.style.width = '28px';
      clone.style.height = '28px';
      clone.style.transform = 'rotate(16deg) scale(0.42)';
      clone.style.opacity = '0.25';
    });
  });

  setTimeout(() => {
    clone.remove();
    bagBtn.classList.remove('is-receiving');
    void bagBtn.offsetWidth;
    bagBtn.classList.add('is-receiving');

    const toast = document.getElementById('bag-toast');
    const toastImg = document.getElementById('bag-toast-img');
    if (toastImg) {
      toastImg.src = saree.image;
      toastImg.alt = saree.name;
    }
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3200);
  }, 730);
}

/* =====================================================
   CUSTOM EDITORIAL DROPDOWN (NO DEFAULT NATIVE SELECT)
   ===================================================== */
function initCustomDrapeDropdown() {
  const wrap = document.getElementById('focus-drape-dropdown');
  const trigger = document.getElementById('drape-trigger');
  const menu = document.getElementById('drape-menu');
  const textEl = document.getElementById('drape-selected-text');

  function renderOptions() {
    menu.innerHTML = '';
    DRAPE_FINISHES.forEach((opt, idx) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `dropdown-option ${idx === state.selectedFinishIndex ? 'is-selected' : ''}`;
      item.textContent = opt.label;
      item.addEventListener('click', () => {
        state.selectedFinishIndex = idx;
        textEl.textContent = opt.label;
        menu.hidden = true;
        wrap.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        renderOptions();
      });
      menu.appendChild(item);
    });
  }

  renderOptions();
  textEl.textContent = DRAPE_FINISHES[state.selectedFinishIndex].label;

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = !menu.hidden;
    menu.hidden = isOpen;
    wrap.classList.toggle('is-open', !isOpen);
    trigger.setAttribute('aria-expanded', String(!isOpen));
  });

  document.addEventListener('click', (e) => {
    if (!wrap.contains(e.target)) {
      menu.hidden = true;
      wrap.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
    }
  });
}

/* =====================================================
   SECTION 1: TRY THE LOOK (15 WOMEN · 3 ANIMATIONS · HOVER DOTS)
   ===================================================== */
function getFilteredModels() {
  if (state.activeModelFilter === 'all') return SAREE_MODELS;
  return SAREE_MODELS.filter((m) => m.category === state.activeModelFilter);
}

function renderModelFilters() {
  const container = document.getElementById('model-filters');
  container.innerHTML = '';
  MODEL_FILTERS.forEach((f) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-pill ${state.activeModelFilter === f.id ? 'is-active' : ''}`;
    btn.textContent = f.label;
    btn.addEventListener('click', () => {
      state.activeModelFilter = f.id;
      renderModelFilters();
      if (window._onRunwayFilterRefresh) window._onRunwayFilterRefresh();
      if (state.focusedModelId !== null) closeFocusedLook();
    });
    container.appendChild(btn);
  });
}

function renderRunwayLineup(onHoverChange) {
  const track = document.getElementById('runway-lineup-track');
  track.innerHTML = '';
  track.scrollLeft = 0;
  const list = getFilteredModels();

  list.forEach((model) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'runway-woman-btn';
    btn.innerHTML = `
      <div class="woman-stage-frame">
        <img class="woman-cutout-img" src="${model.image}" alt="${model.name}" loading="lazy" draggable="false" />
        <div class="woman-hover-dots" aria-hidden="true">
          <span class="woman-dot woman-dot-top">
            <span class="dot-leader-tag">${model.category}</span>
          </span>
          <span class="woman-dot woman-dot-hem">
            <span class="dot-leader-tag">${model.origin}</span>
          </span>
        </div>
      </div>
      <div class="woman-hover-label">
        <strong>${model.name}</strong>
        <span>${formatINR(model.price)} · Tap for story &amp; craft</span>
        <span class="woman-hover-sub">${model.material}</span>
      </div>
    `;
    attachTilt(btn, 6);
    btn.addEventListener('click', () => openFocusedLook(model.id));
    track.appendChild(btn);
  });
}

function openFocusedLook(modelId) {
  state.focusedModelId = Number(modelId);
  state.activeHotspotIdx = 0;

  document.getElementById('runway-lineup-view').hidden = true;
  document.getElementById('runway-focus-view').hidden = false;
  renderFocusedLook();
}

function closeFocusedLook() {
  state.focusedModelId = null;
  document.getElementById('runway-focus-view').hidden = true;
  document.getElementById('runway-lineup-view').hidden = false;
}

let branchTypeTimer = null;

function typeHotspotBranch(branchCard, title, detail) {
  if (branchTypeTimer) clearInterval(branchTypeTimer);
  const titleEl = branchCard.querySelector('strong');
  const detailEl = branchCard.querySelector('span');
  if (!titleEl || !detailEl) return;

  titleEl.textContent = title;
  detailEl.textContent = '';
  branchCard.classList.add('is-typing');

  let pos = 0;
  const total = detail.length;
  branchTypeTimer = setInterval(() => {
    pos = Math.min(total, pos + 3);
    detailEl.textContent = detail.slice(0, pos);
    if (pos >= total) {
      clearInterval(branchTypeTimer);
      branchTypeTimer = null;
      branchCard.classList.remove('is-typing');
    }
  }, 14);
}

function renderFocusedLook() {
  const list = SAREE_MODELS;
  const idx = list.findIndex((m) => m.id === state.focusedModelId);
  const model = list[idx >= 0 ? idx : 0];

  const img = document.getElementById('focus-model-img');
  img.src = model.image;
  img.alt = model.name;

  document.getElementById('focus-brand').textContent = model.brand;
  document.getElementById('focus-name').textContent = model.name;
  document.getElementById('focus-price').textContent = formatINR(model.price);
  document.getElementById('focus-origin').textContent = model.origin;
  document.getElementById('focus-story').textContent = model.story;
  document.getElementById('focus-material').textContent = model.material;
  document.getElementById('focus-swatch').style.background = model.swatch;
  document.getElementById('focus-color').textContent = model.colorName;
  document.getElementById('focus-type').textContent = model.type;
  document.getElementById('focus-zari').textContent = model.zariDetail;
  document.getElementById('focus-blouse').textContent = model.blouseDetail;
  document.getElementById('focus-length').textContent = model.length;

  const hotspotsWrap = document.getElementById('focus-hotspots');
  hotspotsWrap.innerHTML = '';
  model.hotspots.forEach((hs, hIdx) => {
    const node = document.createElement('div');
    const isLeftSide = hs.x < 50;
    const isActive = hIdx === state.activeHotspotIdx;
    node.className = `hotspot-node ${isLeftSide ? 'is-left' : 'is-right'} ${isActive ? 'is-active' : ''}`;
    node.style.left = `${hs.x}%`;
    node.style.top = `${hs.y}%`;

    const dotBtn = document.createElement('button');
    dotBtn.type = 'button';
    dotBtn.className = 'hotspot-dot';
    dotBtn.setAttribute('aria-label', `${hs.title}: ${hs.detail}`);

    const branch = document.createElement('div');
    branch.className = 'hotspot-branch';
    branch.setAttribute('aria-hidden', 'true');
    branch.innerHTML = `
      <span class="hotspot-stem"></span>
      <div class="hotspot-branch-card">
        <strong>${hs.title}</strong>
        <span>${hs.detail}</span>
      </div>
    `;

    dotBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.activeHotspotIdx = hIdx;
      hotspotsWrap.querySelectorAll('.hotspot-node').forEach((n, ni) => {
        n.classList.toggle('is-active', ni === hIdx);
      });
      typeHotspotBranch(branch.querySelector('.hotspot-branch-card'), hs.title, hs.detail);
    });

    node.appendChild(dotBtn);
    node.appendChild(branch);
    hotspotsWrap.appendChild(node);

    if (isActive) {
      typeHotspotBranch(branch.querySelector('.hotspot-branch-card'), hs.title, hs.detail);
    }
  });
}

function initRunwaySection() {
  let runwayItemHovered = false;
  let runwayDragging = false;

  const refreshLineup = () => {
    runwayItemHovered = false;
    renderRunwayLineup((hovered) => {
      runwayItemHovered = hovered;
    });
  };
  window._onRunwayFilterRefresh = refreshLineup;

  renderModelFilters();
  refreshLineup();
  initCustomDrapeDropdown();

  const lineupWrap = document.getElementById('runway-lineup-view');
  const stageDeck = document.getElementById('catwalk-stage-deck');
  const track = document.getElementById('runway-lineup-track');
  let runwayDir = 1;
  let animPhase = 0;
  let mobileSlideIdx = 0;

  enableHorizontalDragScroll(track, (dragging) => {
    runwayDragging = dragging;
  });

  // Reliable pointermove hit-test across standing woman silhouettes (zero dimming or pause on blank runway space)
  track.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    let found = null;
    const kids = track.children;
    for (let i = 0; i < kids.length; i++) {
      const card = kids[i];
      const frame = card.querySelector('.woman-stage-frame') || card;
      const r = frame.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom + 8) {
        found = card;
        break;
      }
    }
    for (let i = 0; i < kids.length; i++) {
      kids[i].classList.toggle('is-hovered', kids[i] === found);
    }
    track.classList.toggle('has-hovered', Boolean(found));
    runwayItemHovered = Boolean(found);
  });

  track.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return;
    for (let i = 0; i < track.children.length; i++) {
      track.children[i].classList.remove('is-hovered');
    }
    track.classList.remove('has-hovered');
    runwayItemHovered = false;
  });

  // Mobile (< 900px): Show 1 centered model at a time, pause cleanly ~1.55s, then smoothly transition to next!
  setInterval(() => {
    const paused = runwayItemHovered || runwayDragging;
    if (window.innerWidth >= 900 || lineupWrap.hidden || paused) return;
    const count = track.children.length;
    if (count <= 1) return;
    mobileSlideIdx = (mobileSlideIdx + 1) % count;
    const cardW = track.clientWidth;
    if (cardW > 0) {
      track.scrollTo({ left: mobileSlideIdx * cardW, behavior: 'smooth' });
    }
  }, 1550);

  // Gold Ramp Glide default continuous flow — pauses ONLY when cursor is actually on a model item or dragging!
  function tickRunwayMotion() {
    animPhase += 0.026;
    if (!lineupWrap.hidden) {
      const isMobile = window.innerWidth < 900;
      const maxS = track.scrollWidth - track.clientWidth;
      const isPaused = runwayItemHovered || runwayDragging;

      if (!isMobile && !isPaused && maxS > 12) {
        track.scrollLeft += 0.58 * runwayDir;
        if (track.scrollLeft >= maxS - 2) runwayDir = -1;
        else if (track.scrollLeft <= 1) runwayDir = 1;
      }

      if (stageDeck) {
        const deckBreath = Math.sin(animPhase * 0.9) * 2.4;
        stageDeck.style.transform = `translate3d(0, ${deckBreath.toFixed(1)}px, 0)`;
      }

      const vpRect = track.getBoundingClientRect();
      const vpCenter = vpRect.left + vpRect.width / 2;
      const children = track.children;

      for (let i = 0; i < children.length; i++) {
        const card = children[i];
        const r = card.getBoundingClientRect();
        const cardCenter = r.left + r.width / 2;
        const normDist = (cardCenter - vpCenter) / Math.max(1, vpRect.width / 2);
        const absD = Math.min(1.3, Math.abs(normDist));

        let scale = 1, y = 0, ry = 0, op = 1;

        if (isMobile) {
          scale = 1;
          y = Math.sin(animPhase * 1.8 + i * 0.9) * 2.5 + 8;
        } else {
          // Gold Ramp Glide (permanent default): center woman steps forward onto curved gold lip; flanks rise softly
          const curve = 1 - Math.min(1, absD);
          scale = 0.78 + curve * 0.34;
          y = 26 * curve - 24 + Math.sin(animPhase * 1.6 + i * 0.7) * 2.2;
          ry = -normDist * 7;
          op = Math.max(0.76, 0.8 + curve * 0.2);
        }

        card.style.setProperty('--rw-y', `${y.toFixed(1)}px`);
        card.style.setProperty('--rw-scale', scale.toFixed(3));
        card.style.setProperty('--rw-ry', `${ry.toFixed(2)}deg`);
        card.style.setProperty('--rw-rot', '0deg');
        card.style.setProperty('--rw-opacity', op.toFixed(2));
      }
    }
    requestAnimationFrame(tickRunwayMotion);
  }
  requestAnimationFrame(tickRunwayMotion);

  document.getElementById('focus-back-btn').addEventListener('click', closeFocusedLook);

  const portraitWrap = document.getElementById('focus-portrait-wrap');
  const stageCard = document.getElementById('focus-stage-card');
  stageCard.addEventListener('pointermove', (e) => {
    const rect = stageCard.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    portraitWrap.style.transform = `perspective(950px) rotateY(${(nx * 10).toFixed(2)}deg) rotateX(${(-ny * 6).toFixed(2)}deg)`;
  });
  stageCard.addEventListener('pointerleave', () => {
    portraitWrap.style.transform = 'perspective(950px) rotateY(0deg) rotateX(0deg)';
  });

  document.getElementById('focus-add-btn').addEventListener('click', () => {
    const model = getSareeById(state.focusedModelId);
    const finishText =
      DRAPE_FINISHES[state.selectedFinishIndex]?.label || DRAPE_FINISHES[0].label;
    flyToBagAnimation(document.getElementById('focus-model-img'), model, finishText);
  });
}

/* =====================================================
   SECTION 2: U-BENT RAIL + THREAD CORDS + SAREE-PRINT INLINE CARDS
   ===================================================== */
function getFilteredRailSarees() {
  if (state.activeRailFilter === 'all') return RAIL_SAREES;
  return RAIL_SAREES.filter((r) => r.category === state.activeRailFilter);
}

function renderRailFilters() {
  const container = document.getElementById('rail-filters');
  container.innerHTML = '';
  RAIL_FILTERS.forEach((f) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-pill ${state.activeRailFilter === f.id ? 'is-active' : ''}`;
    btn.textContent = f.label;
    btn.addEventListener('click', () => {
      state.activeRailFilter = f.id;
      renderRailFilters();
      renderHangingRail();
    });
    container.appendChild(btn);
  });
}

function renderHangingRail() {
  const row = document.getElementById('hanger-items-row');
  row.innerHTML = '';
  row.classList.remove('has-active');
  const items = getFilteredRailSarees();

  items.forEach((saree) => {
    const card = document.createElement('div');
    card.className = 'hanger-saree-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.dataset.sareeId = String(saree.id);
    const isGoldTag =
      saree.tag && (saree.tag.includes('Limited') || saree.tag.includes('Reserve') || saree.tag.includes('New'));
    const hangTagMarkup = saree.tag
      ? `<span class="rail-hang-tag ${isGoldTag ? 'is-gold-tag' : ''}">${saree.tag}</span>`
      : '';

    card.innerHTML = `
      <span class="hanger-cord" aria-hidden="true"></span>
      ${hangTagMarkup}
      <div class="hanger-img-wrap">
        <img src="${saree.image}" alt="${saree.name}" loading="lazy" draggable="false" />
        <div class="rail-inline-dots" aria-hidden="true">
          <span class="rail-dot rail-dot-body">
            <span class="rail-dot-tag">${saree.category}</span>
          </span>
          <span class="rail-dot rail-dot-border">
            <span class="rail-dot-tag">${saree.origin}</span>
          </span>
        </div>
      </div>
      <div class="hanger-inline-details" style="--card-saree-bg: url('${saree.image}')">
        <div class="card-print-bg" aria-hidden="true"></div>
        <div class="card-print-frost" aria-hidden="true"></div>
        <strong class="inline-title">${saree.name}</strong>
        <span class="inline-color-chip">
          <span class="swatch-dot" style="background:${saree.swatch}; width:10px; height:10px;"></span>
          <span>${saree.colorName}</span>
        </span>
        <span class="inline-tap-hint">Tap saree to expand material &amp; weave</span>
        <div class="inline-extra-details">
          <span><strong>Material:</strong> ${saree.material}</span>
          <span><strong>Cloth Type:</strong> ${saree.type}</span>
          <span><strong>Zari:</strong> ${saree.zariDetail}</span>
          <span><strong>Length:</strong> ${saree.length}</span>
        </div>
        <div class="inline-buy-row">
          <span class="inline-price">${formatINR(saree.price)}</span>
          <button type="button" class="hanger-quick-add" data-add-rail="${saree.id}">Add to bag</button>
        </div>
      </div>
    `;
    attachTilt(card, 7);

    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-add-rail]')) {
        e.stopPropagation();
        const imgEl = card.querySelector('.hanger-img-wrap img');
        flyToBagAnimation(imgEl, saree, DRAPE_FINISHES[0].label);
        return;
      }
      const wasExpanded = card.classList.contains('is-expanded');
      row.querySelectorAll('.hanger-saree-card').forEach((c) => {
        c.classList.remove('is-active', 'is-expanded');
      });
      if (wasExpanded) {
        row.classList.remove('has-active');
        if (window._setRailHoverPause) window._setRailHoverPause(false);
      } else {
        card.classList.add('is-active', 'is-expanded');
        row.classList.add('has-active');
        if (window._setRailHoverPause) window._setRailHoverPause(true);
      }
    });

    row.appendChild(card);
  });
}

function initRailSection() {
  renderRailFilters();

  const railShell = document.getElementById('rail-stage-shell');
  const viewport = document.getElementById('hanger-rail-viewport');
  const row = document.getElementById('hanger-items-row');
  const uPath = document.getElementById('u-rail-path');
  const uRedGlow = document.getElementById('u-rail-red-glow');
  const uRedOrb = document.getElementById('u-rail-red-orb');
  let itemHovered = false;
  let railDragging = false;
  let dir = 1;

  window._setRailHoverPause = (val) => {
    itemHovered = Boolean(val);
  };

  renderHangingRail();

  enableHorizontalDragScroll(viewport, (dragging) => {
    railDragging = dragging;
  });

  // Rock-solid pointermove hit-test across hangers, brass cords, steel rail line & open inline details!
  function clearRailSelection() {
    row.querySelectorAll('.hanger-saree-card').forEach((c) => {
      c.classList.remove('is-active', 'is-expanded');
    });
    row.classList.remove('has-active');
    itemHovered = false;
  }

  railShell.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || railDragging) return;
    const shellRect = railShell.getBoundingClientRect();
    let hitCard = null;
    const kids = row.children;

    for (let i = 0; i < kids.length; i++) {
      const card = kids[i];
      const imgWrap = card.querySelector('.hanger-img-wrap');
      if (!imgWrap) continue;
      const r = imgWrap.getBoundingClientRect();
      const details = card.querySelector('.hanger-inline-details');
      const isCardOpen = card.classList.contains('is-active') || card.classList.contains('is-expanded');
      let minX = r.left - 4;
      let maxX = r.right + 4;
      let maxY = r.bottom + 14;
      if (isCardOpen && details) {
        const dr = details.getBoundingClientRect();
        minX = Math.min(minX, dr.left);
        maxX = Math.max(maxX, dr.right);
        maxY = Math.max(maxY, dr.bottom + 4);
      }
      if (e.clientX >= minX && e.clientX <= maxX && e.clientY >= shellRect.top && e.clientY <= maxY) {
        hitCard = card;
        break;
      }
    }

    if (hitCard) {
      for (let i = 0; i < kids.length; i++) {
        const c = kids[i];
        if (c === hitCard) c.classList.add('is-active');
        else c.classList.remove('is-active', 'is-expanded');
      }
      row.classList.add('has-active');
      itemHovered = true;
    } else {
      clearRailSelection();
    }
  });

  railShell.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'touch') clearRailSelection();
  });

  // Dismiss any expanded touch/click saree card immediately if user clicks/taps outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.hanger-saree-card')) clearRailSelection();
  });

  function evalQuadraticBezierY(t, yEnd, yMid) {
    const u = 1 - t;
    return u * u * yEnd + 2 * u * t * yMid + t * t * yEnd;
  }

  function tickRailCurveAndGlide() {
    const hasPinned = row.classList.contains('has-active');
    const maxScroll = viewport.scrollWidth - viewport.clientWidth;
    if (!itemHovered && !railDragging && !hasPinned && maxScroll > 20) {
      viewport.scrollLeft += 0.55 * dir;
      if (viewport.scrollLeft >= maxScroll - 2) dir = -1;
      else if (viewport.scrollLeft <= 1) dir = 1;
    }

    const isMobile = window.innerWidth < 900;
    const dipPx = isMobile ? 36 : 26;
    const yEnd = 10;
    const yCtrl = yEnd + dipPx * 2;
    if (uPath) {
      uPath.setAttribute('d', `M 0,${yEnd} Q 600,${yCtrl} 1200,${yEnd}`);
    }

    const vpRect = viewport.getBoundingClientRect();
    const vpW = Math.max(1, vpRect.width);
    const items = row.children;
    let activeT = null;

    for (let i = 0; i < items.length; i++) {
      const card = items[i];
      const r = card.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (r.left + r.width / 2 - vpRect.left) / vpW));
      const sag = 4 * t * (1 - t) * dipPx;
      const tilt = (0.5 - t) * (isMobile ? 4.5 : 2.2);
      card.style.setProperty('--u-drop', `${sag.toFixed(1)}px`);
      card.style.setProperty('--u-tilt', `${tilt.toFixed(2)}deg`);
      if (card.classList.contains('is-active')) activeT = t;
    }

    // Highlight glowing wine-red arc + orb directly on top of hovered/expanded hanger
    if (uRedGlow && uRedOrb) {
      if (activeT !== null) {
        const t0 = Math.max(0, activeT - 0.13);
        const t1 = Math.min(1, activeT + 0.13);
        const x0 = t0 * 1200;
        const y0 = evalQuadraticBezierY(t0, yEnd, yCtrl);
        const x1 = t1 * 1200;
        const y1 = evalQuadraticBezierY(t1, yEnd, yCtrl);
        const tm = (t0 + t1) / 2;
        const xm = tm * 1200;
        const ym = evalQuadraticBezierY(tm, yEnd, yCtrl) + (1 - Math.abs(tm - 0.5) * 2) * 2;

        const cxOrb = activeT * 1200;
        const cyOrb = evalQuadraticBezierY(activeT, yEnd, yCtrl);
        uRedGlow.setAttribute('d', `M ${x0.toFixed(1)},${y0.toFixed(1)} Q ${xm.toFixed(1)},${ym.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`);
        uRedGlow.setAttribute('opacity', '1');
        uRedOrb.setAttribute('cx', cxOrb.toFixed(1));
        uRedOrb.setAttribute('cy', cyOrb.toFixed(1));
        uRedOrb.setAttribute('opacity', '1');
      } else {
        uRedGlow.setAttribute('opacity', '0');
        uRedOrb.setAttribute('opacity', '0');
      }
    }

    requestAnimationFrame(tickRailCurveAndGlide);
  }
  requestAnimationFrame(tickRailCurveAndGlide);
}

/* =====================================================
   BAG + INDIAN RUPEE RECEIPT
   ===================================================== */
function addToCart(sareeId, finishLabel) {
  const existing = state.cart.find(
    (entry) => entry.sareeId === sareeId && entry.finishLabel === finishLabel
  );
  if (existing) existing.qty += 1;
  else state.cart.push({ sareeId, finishLabel, qty: 1 });
  saveCart();
  updateBadges();
}

function updateBadges() {
  const totalCount = state.cart.reduce((sum, e) => sum + e.qty, 0);
  const badge = document.getElementById('bag-badge');
  badge.textContent = String(totalCount);
  badge.hidden = totalCount === 0;

  const receiptBtn = document.getElementById('open-last-receipt');
  if (receiptBtn) receiptBtn.hidden = !state.lastReceipt;
}

/* =====================================================
   LOGIN / SIGN UP + BAG GST / FREE DELIVERY / PIN & LOCATION
   ===================================================== */
function syncAuthUI() {
  const loginBtn = document.getElementById('nav-login-btn');
  const signupBtn = document.getElementById('nav-signup-btn');
  const userPill = document.getElementById('nav-user-pill');

  if (state.user) {
    if (loginBtn) loginBtn.hidden = true;
    if (signupBtn) signupBtn.hidden = true;
    if (userPill) {
      const first = (state.user.name || 'Member').split(' ')[0];
      userPill.textContent = `Hi, ${first}`;
      userPill.hidden = false;
    }
    const nameEl = document.getElementById('order-name');
    if (nameEl && state.user.name) nameEl.value = state.user.name;
    const contact = state.user.contact || '';
    if (contact.includes('@')) {
      const emailEl = document.getElementById('order-email');
      if (emailEl) emailEl.value = contact;
    } else if (/^\+?\d{7,}/.test(contact.replace(/\s+/g, ''))) {
      const phoneEl = document.getElementById('order-phone');
      if (phoneEl) phoneEl.value = contact;
    }
  } else {
    if (loginBtn) loginBtn.hidden = false;
    if (signupBtn) signupBtn.hidden = false;
    if (userPill) userPill.hidden = true;
  }
}

function initAuthModal() {
  const modal = document.getElementById('auth-modal');
  const titleEl = document.getElementById('auth-modal-title');
  const nameWrap = document.getElementById('auth-name-wrap');
  const submitBtn = document.getElementById('auth-submit-btn');
  const feedbackEl = document.getElementById('auth-feedback');
  const tabLogin = document.getElementById('tab-login');
  const tabSignup = document.getElementById('tab-signup');
  let mode = 'login';

  function setMode(nextMode) {
    mode = nextMode;
    const isSignup = mode === 'signup';
    tabLogin.classList.toggle('is-active', !isSignup);
    tabSignup.classList.toggle('is-active', isSignup);
    nameWrap.hidden = !isSignup;
    titleEl.textContent = isSignup ? 'Create Atelier Account' : 'Welcome Back';
    submitBtn.textContent = isSignup ? 'Sign Up & Continue →' : 'Login to FashionView →';
    feedbackEl.hidden = true;
  }

  function openAuth(nextMode) {
    setMode(nextMode);
    modal.hidden = false;
  }

  document.getElementById('nav-login-btn')?.addEventListener('click', () => openAuth('login'));
  document.getElementById('nav-signup-btn')?.addEventListener('click', () => openAuth('signup'));
  document.getElementById('auth-close')?.addEventListener('click', () => {
    modal.hidden = true;
  });
  modal.addEventListener('click', (e) => {
    if (e.target.id === 'auth-modal') modal.hidden = true;
  });

  tabLogin.addEventListener('click', () => setMode('login'));
  tabSignup.addEventListener('click', () => setMode('signup'));

  document.getElementById('nav-user-pill')?.addEventListener('click', () => {
    state.user = null;
    try {
      localStorage.removeItem(STORAGE_USER_KEY);
    } catch {}
    syncAuthUI();
  });

  document.getElementById('auth-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const rawName = (document.getElementById('auth-name')?.value || '').trim();
    const contact = (document.getElementById('auth-contact')?.value || '').trim();
    const password = document.getElementById('auth-password')?.value || '';

    if (mode === 'signup' && rawName.length < 2) {
      feedbackEl.textContent = 'Please enter your full name to sign up.';
      feedbackEl.classList.remove('is-ok');
      feedbackEl.hidden = false;
      return;
    }
    if (contact.length < 5 || password.length < 4) {
      feedbackEl.textContent = 'Enter a valid email/mobile and password (min 4 chars).';
      feedbackEl.classList.remove('is-ok');
      feedbackEl.hidden = false;
      return;
    }

    const derivedName =
      mode === 'signup'
        ? rawName
        : contact.includes('@')
          ? contact.split('@')[0].replace(/[._-]+/g, ' ')
          : 'Ananya Sharma';
    const prettyName = derivedName.replace(/\b\w/g, (c) => c.toUpperCase());

    state.user = { name: prettyName, contact };
    try {
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(state.user));
    } catch {}
    syncAuthUI();
    feedbackEl.textContent = `✓ Signed in as ${prettyName}`;
    feedbackEl.classList.add('is-ok');
    feedbackEl.hidden = false;
    setTimeout(() => {
      modal.hidden = true;
    }, 550);
  });

  syncAuthUI();
}

const PIN_REGION_PREFIXES = {
  110: 'New Delhi, Delhi',
  221: 'Varanasi, Uttar Pradesh',
  302: 'Jaipur, Rajasthan',
  380: 'Ahmedabad, Gujarat',
  400: 'Mumbai, Maharashtra',
  411: 'Pune, Maharashtra',
  500: 'Hyderabad, Telangana',
  515: 'Dharmavaram, Andhra Pradesh',
  520: 'Vijayawada, Andhra Pradesh',
  530: 'Visakhapatnam, Andhra Pradesh',
  560: 'Bengaluru, Karnataka',
  570: 'Mysuru, Karnataka',
  600: 'Chennai, Tamil Nadu',
  631: 'Kanchipuram, Tamil Nadu',
  682: 'Kochi, Kerala',
  700: 'Kolkata, West Bengal',
  751: 'Bhubaneswar, Odisha',
};

async function lookupIndianPin(pin) {
  const statusEl = document.getElementById('location-status');
  const cityEl = document.getElementById('order-city');
  const cleanPin = (pin || '').replace(/\D/g, '').slice(0, 6);
  if (cleanPin.length !== 6) {
    if (statusEl) {
      statusEl.textContent = 'Enter a 6-digit Indian PIN code for auto city/state.';
      statusEl.classList.remove('is-verified');
    }
    return;
  }

  const prefix3 = cleanPin.slice(0, 3);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
    const res = await fetch(`https://api.postalpincode.in/pincode/${cleanPin}`, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const post = data?.[0]?.PostOffice?.[0];
      if (post) {
        const place = `${post.District}, ${post.State}`;
        if (cityEl) cityEl.value = place;
        if (statusEl) {
          statusEl.textContent = `✓ PIN ${cleanPin} verified · ${post.Name}, ${place}`;
          statusEl.classList.add('is-verified');
        }
        return;
      }
    }
  } catch {}

  const fallbackCity = PIN_REGION_PREFIXES[prefix3] || 'Free Insured Delivery · India PIN';
  if (PIN_REGION_PREFIXES[prefix3] && cityEl) cityEl.value = fallbackCity;
  if (statusEl) {
    statusEl.textContent = `✓ PIN ${cleanPin} ready · ${fallbackCity}`;
    statusEl.classList.add('is-verified');
  }
}

function getCartSubtotal() {
  return state.cart.reduce((sum, entry) => {
    const s = getSareeById(entry.sareeId);
    return sum + s.price * entry.qty;
  }, 0);
}

function getCartGST(subtotal = getCartSubtotal()) {
  return Math.round(subtotal * 0.05);
}

function getCartTotal() {
  const sub = getCartSubtotal();
  return sub + getCartGST(sub);
}

function openBagModal() {
  renderBagBody();
  document.getElementById('bag-modal').hidden = false;
}

function renderBagBody() {
  const body = document.getElementById('bag-items');
  body.innerHTML = '';

  if (state.cart.length === 0) {
    body.innerHTML =
      '<div class="bag-empty">Your FashionView saree bag is empty. Hover or tap a saree to add it.</div>';
    document.getElementById('bag-subtotal').textContent = formatINR(0);
    document.getElementById('bag-gst').textContent = formatINR(0);
    document.getElementById('bag-total').textContent = formatINR(0);
    document.getElementById('checkout-btn').disabled = true;
    return;
  }

  document.getElementById('checkout-btn').disabled = false;

  state.cart.forEach((entry, index) => {
    const item = getSareeById(entry.sareeId);
    const row = document.createElement('div');
    row.className = 'bag-row';
    row.innerHTML = `
      <img src="${item.image}" alt="${item.name}" />
      <div class="bag-row-info">
        <strong>${item.name}</strong>
        <span>${item.colorName} · ${formatINR(item.price)}</span>
        <span>${entry.finishLabel}</span>
      </div>
      <div class="bag-qty-controls">
        <button type="button" class="qty-btn" data-act="dec" data-idx="${index}">−</button>
        <strong>${entry.qty}</strong>
        <button type="button" class="qty-btn" data-act="inc" data-idx="${index}">+</button>
      </div>
    `;
    row.querySelectorAll('.qty-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        if (btn.dataset.act === 'inc') state.cart[idx].qty += 1;
        else {
          state.cart[idx].qty -= 1;
          if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
        }
        saveCart();
        updateBadges();
        renderBagBody();
      });
    });
    body.appendChild(row);
  });

  const subtotal = getCartSubtotal();
  const gst = getCartGST(subtotal);
  const grandTotal = subtotal + gst;
  document.getElementById('bag-subtotal').textContent = formatINR(subtotal);
  document.getElementById('bag-gst').textContent = formatINR(gst);
  document.getElementById('bag-total').textContent = formatINR(grandTotal);
}

function openReceiptModal(receipt) {
  document.getElementById('receipt-order-no').textContent = receipt.orderNo;
  document.getElementById('receipt-date').textContent = receipt.dateStr;
  document.getElementById('receipt-customer').textContent = `${receipt.customer} · ${receipt.addressSummary}`;
  document.getElementById('receipt-payment').textContent = receipt.payment;

  const linesEl = document.getElementById('receipt-lines');
  linesEl.innerHTML = '';
  let count = 0;

  receipt.items.forEach((it) => {
    count += it.qty;
    const row = document.createElement('div');
    row.className = 'receipt-item';
    row.innerHTML = `
      <div>
        <strong>${it.name}</strong>
        <span class="receipt-item-sub">${it.colorName} · Qty ${it.qty}</span>
      </div>
      <strong>${formatINR(it.price * it.qty)}</strong>
    `;
    linesEl.appendChild(row);
  });

  document.getElementById('receipt-subtotal').textContent = formatINR(receipt.subtotal ?? receipt.total);
  document.getElementById('receipt-gst').textContent = formatINR(receipt.gst ?? 0);
  document.getElementById('receipt-summary-meta').textContent =
    `${count} SILK ${count === 1 ? 'SAREE' : 'SAREES'} · FREE ZARI BOX & INSURED DELIVERY`;
  document.getElementById('receipt-grand-total').textContent = formatINR(receipt.total);
  document.getElementById('receipt-modal').hidden = false;
}

function initBagAndReceipt() {
  document.getElementById('bag-trigger').addEventListener('click', openBagModal);
  document.getElementById('toast-open-bag').addEventListener('click', () => {
    document.getElementById('bag-toast').hidden = true;
    openBagModal();
  });
  document.getElementById('bag-close').addEventListener('click', () => {
    document.getElementById('bag-modal').hidden = true;
  });
  document.getElementById('bag-modal').addEventListener('click', (e) => {
    if (e.target.id === 'bag-modal') document.getElementById('bag-modal').hidden = true;
  });

  const pinInput = document.getElementById('order-pin');
  pinInput?.addEventListener('input', () => {
    pinInput.value = pinInput.value.replace(/\D/g, '').slice(0, 6);
    if (pinInput.value.length === 6) lookupIndianPin(pinInput.value);
  });

  document.getElementById('detect-location-btn')?.addEventListener('click', () => {
    const statusEl = document.getElementById('location-status');
    const cityEl = document.getElementById('order-city');
    const addrEl = document.getElementById('order-address');

    if (!navigator.geolocation) {
      if (statusEl) statusEl.textContent = 'Geolocation unavailable — enter 6-digit PIN directly.';
      return;
    }

    if (statusEl) {
      statusEl.textContent = 'Detecting location…';
      statusEl.classList.remove('is-verified');
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`;
          const res = await fetch(url, { headers: { Accept: 'application/json' } });
          if (res.ok) {
            const info = await res.json();
            const a = info.address || {};
            const pin = (a.postcode || '').replace(/\D/g, '').slice(0, 6);
            const city = a.city || a.town || a.village || a.state_district || 'Detected City';
            const stateName = a.state || 'India';
            const road = [a.house_number, a.road, a.suburb || a.neighbourhood].filter(Boolean).join(', ');
            if (pin && pinInput) pinInput.value = pin;
            if (cityEl) cityEl.value = `${city}, ${stateName}`;
            if (road && addrEl) addrEl.value = road;
            if (statusEl) {
              statusEl.textContent = `✓ Location detected · ${city}, ${stateName}${pin ? ` (${pin})` : ''}`;
              statusEl.classList.add('is-verified');
            }
            return;
          }
        } catch {}
        if (statusEl) {
          statusEl.textContent = `✓ GPS locked (${latitude.toFixed(2)}°N, ${longitude.toFixed(2)}°E) · Free Delivery Active`;
          statusEl.classList.add('is-verified');
        }
      },
      () => {
        // Fallback smoothly to current PIN lookup if permission dismissed or headless
        const pin = (pinInput?.value || '400001').replace(/\D/g, '').slice(0, 6);
        lookupIndianPin(pin || '400001');
      },
      { timeout: 6000 }
    );
  });

  document.querySelectorAll('#payment-pills .pay-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.paymentMethod = btn.dataset.pay;
      document.querySelectorAll('#payment-pills .pay-pill').forEach((p) => {
        p.classList.toggle('is-selected', p.dataset.pay === state.paymentMethod);
      });
    });
  });

  document.getElementById('open-last-receipt').addEventListener('click', () => {
    if (!state.lastReceipt) return;
    document.getElementById('bag-modal').hidden = true;
    openReceiptModal(state.lastReceipt);
  });

  document.getElementById('checkout-btn').addEventListener('click', () => {
    if (state.cart.length === 0) return;

    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const dateStr = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()} ${pad(
      now.getHours()
    )}:${pad(now.getMinutes())}`;
    const code = Math.random().toString(36).substring(2, 9).toUpperCase();
    const customer = (document.getElementById('order-name')?.value || 'Ananya Sharma').trim();
    const phone = (document.getElementById('order-phone')?.value || '+91 98765 43210').trim();
    const address = (document.getElementById('order-address')?.value || '14 Marine Drive').trim();
    const city = (document.getElementById('order-city')?.value || 'Mumbai, Maharashtra').trim();
    const pin = (document.getElementById('order-pin')?.value || '400001').trim();
    const subtotal = getCartSubtotal();
    const gst = getCartGST(subtotal);

    const receipt = {
      orderNo: `№ FV-${code}`,
      dateStr,
      customer,
      phone,
      addressSummary: `${address}, ${city} · PIN ${pin}`,
      payment: state.paymentMethod,
      subtotal,
      gst,
      total: subtotal + gst,
      items: state.cart.map((entry) => {
        const s = getSareeById(entry.sareeId);
        return {
          name: s.name,
          colorName: s.colorName,
          qty: entry.qty,
          price: s.price,
        };
      }),
    };

    state.lastReceipt = receipt;
    try {
      localStorage.setItem(STORAGE_RECEIPT_KEY, JSON.stringify(receipt));
    } catch {}
    state.cart = [];
    saveCart();
    updateBadges();
    document.getElementById('bag-modal').hidden = true;
    openReceiptModal(receipt);
  });

  const closeReceipt = () => {
    document.getElementById('receipt-modal').hidden = true;
  };
  document.getElementById('receipt-close').addEventListener('click', closeReceipt);
  document.getElementById('receipt-return').addEventListener('click', closeReceipt);
}

/* =====================================================
   BOOT
   ===================================================== */
function bootstrap() {
  initCurtainEntrance();
  initClothPhysicsNavbar();
  initAuthModal();
  initRunwaySection();
  initRailSection();
  initBagAndReceipt();
  updateBadges();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

bootstrap();
