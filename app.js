// Estado Global da Aplicação iFood Comer Fora
const DEFAULT_METRICS = {
  searches: 42,
  actions: 12,
  lastLatency: 640,
  usingFallback: false,
  occasionCounts: {
    "Encontro": 18,
    "Happy Hour": 15,
    "Família": 9,
    "Aniversário": 7
  },
  activities: [
    { id: "ACT-901", user: "Mariana S.", restaurant: "Osteria Nonna Rosa", type: "Reserva + 2 por 1", guests: 2, time: "Hoje, 10:42" },
    { id: "ACT-902", user: "Grupo Firma (Kayo)", restaurant: "Quintal do Espeto & Chopp", type: "Reserva 10 pessoas", guests: 10, time: "Hoje, 10:15" }
  ]
};

const PARTNER_RESTAURANT_PROFILES = {
  "osteria-nonna": {
    name: "Osteria Nonna Rosa",
    subtitle: "Salão italiano em Pinheiros • 40 lugares • Foco em 2 por 1 e jantares",
    occupancyPct: 78,
    seatsOccupied: 31,
    seatsTotal: 40,
    estimatedRevenue: "R$ 6.450",
    couponsRedeemed: 29,
    retentionRate: "34.8%",
    hourly: [
      { label: "12h–15h (Almoço)", pct: 68 },
      { label: "18h–20h (Início Noite)", pct: 74 },
      { label: "20h–22h30 (Pico Jantar)", pct: 92 }
    ]
  },
  "quintal-espeto": {
    name: "Quintal do Espeto & Chopp",
    subtitle: "Bar & área aberta na Vila Madalena • 85 lugares • Foco em happy hour",
    occupancyPct: 84,
    seatsOccupied: 71,
    seatsTotal: 85,
    estimatedRevenue: "R$ 9.820",
    couponsRedeemed: 46,
    retentionRate: "41.2%",
    hourly: [
      { label: "16h–18h (Warm-up)", pct: 55 },
      { label: "18h–21h (Happy Hour)", pct: 95 },
      { label: "21h–00h (Noite)", pct: 82 }
    ]
  },
  "izakaya-kuroki": {
    name: "Izakaya Kuroki",
    subtitle: "Japonesa contemporânea em Pinheiros • 32 lugares • Foco em encontros",
    occupancyPct: 72,
    seatsOccupied: 23,
    seatsTotal: 32,
    estimatedRevenue: "R$ 5.190",
    couponsRedeemed: 18,
    retentionRate: "29.5%",
    hourly: [
      { label: "18h30–20h (Abertura)", pct: 60 },
      { label: "20h–22h (Pico)", pct: 88 },
      { label: "22h–00h (Drinks)", pct: 68 }
    ]
  }
};

function loadSafeMetrics() {
  try {
    const raw = JSON.parse(localStorage.getItem("ifood_cf_metrics") || "null");
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_METRICS));
    return {
      searches: Number(raw.searches) || DEFAULT_METRICS.searches,
      actions: Number(raw.actions) || DEFAULT_METRICS.actions,
      lastLatency: Number(raw.lastLatency) || DEFAULT_METRICS.lastLatency,
      usingFallback: Boolean(raw.usingFallback),
      occasionCounts: { ...DEFAULT_METRICS.occasionCounts, ...(raw.occasionCounts || {}) },
      activities: Array.isArray(raw.activities) && raw.activities.length ? raw.activities : [...DEFAULT_METRICS.activities]
    };
  } catch (e) {
    return JSON.parse(JSON.stringify(DEFAULT_METRICS));
  }
}

let appState = {
  currentView: "home",
  selectedDay: "sex",
  activeChip: null,
  activePromoCategory: null,
  lastQuery: "",
  filteredRestaurants: [...RESTAURANTS],
  currentDetailId: null,
  currentDetailTab: "beneficios",
  partnerSelectedId: "osteria-nonna",
  wallet: JSON.parse(localStorage.getItem("ifood_cf_wallet") || "[]"),
  metrics: loadSafeMetrics(),
  voteSession: {
    candidates: ["osteria-nonna", "izakaya-kuroki", "verde-oliva-bistro"],
    votes: []
  }
};

// ==========================================
// INICIALIZAÇÃO
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  loadVoteFromUrlOrStorage();
  renderNearbyCarousel();
  reapplyCurrentFilters(false);
  updateBadges();
  lucide.createIcons();
});

// ==========================================
// NAVEGAÇÃO DO APP REAL (HOME -> GAVETA -> COMER FORA)
// ==========================================
function openExploreDrawer() {
  const drawer = document.getElementById("drawer-explore");
  if (drawer) {
    drawer.classList.remove("hidden");
    lucide.createIcons();
  }
}

function closeExploreDrawer() {
  const drawer = document.getElementById("drawer-explore");
  if (drawer) drawer.classList.add("hidden");
}

function enterComerFora() {
  switchView("client");
}

function switchView(viewName) {
  appState.currentView = viewName;
  const viewHome = document.getElementById("view-home");
  const viewClient = document.getElementById("view-client");
  const viewPartner = document.getElementById("view-partner");

  if (viewHome) viewHome.classList.add("hidden");
  if (viewClient) viewClient.classList.add("hidden");
  if (viewPartner) viewPartner.classList.add("hidden");

  if (viewName === "home" && viewHome) {
    viewHome.classList.remove("hidden");
  } else if (viewName === "client" && viewClient) {
    viewClient.classList.remove("hidden");
  } else if (viewName === "partner" && viewPartner) {
    viewPartner.classList.remove("hidden");
    renderPartnerDashboard();
  }
  lucide.createIcons();
}

// ==========================================
// ANIMAÇÃO DE PENSAMENTO DO CONCIERGE IA
// ==========================================
let _thinkingInterval = null;

function setThinkingState(isThinking) {
  const btn = document.getElementById("btn-search");
  const thinkingBox = document.getElementById("ai-thinking-box");
  const interpBox = document.getElementById("ai-interpretation-box");
  const listContainer = document.getElementById("restaurant-list");
  const stepText = document.getElementById("ai-thinking-step");

  if (isThinking) {
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<span class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin inline-block"></span>`;
    }
    if (interpBox) interpBox.classList.add("hidden");
    if (thinkingBox) thinkingBox.classList.remove("hidden");

    const steps = [
      "Interpretando ocasião, clima e restrições...",
      "Verificando capacidade das mesas e benefícios ativos...",
      "Ranqueando melhores restaurantes em São Paulo..."
    ];
    let stepIdx = 0;
    if (stepText) stepText.textContent = steps[0];
    clearInterval(_thinkingInterval);
    _thinkingInterval = setInterval(() => {
      stepIdx = (stepIdx + 1) % steps.length;
      if (stepText) stepText.textContent = steps[stepIdx];
    }, 650);

    if (listContainer) {
      listContainer.innerHTML = [1, 2].map(() => `
        <div class="rounded-2xl border border-stone-200 bg-white overflow-hidden animate-pulse">
          <div class="h-36 bg-stone-200"></div>
          <div class="p-3 space-y-2.5">
            <div class="h-3 bg-stone-200 rounded-full w-3/4"></div>
            <div class="h-8 bg-stone-100 rounded-xl w-full"></div>
            <div class="flex justify-between pt-1">
              <div class="h-4 bg-stone-200 rounded-full w-24"></div>
              <div class="h-6 bg-red-100 rounded-full w-24"></div>
            </div>
          </div>
        </div>
      `).join("");
    }
    lucide.createIcons();
  } else {
    clearInterval(_thinkingInterval);
    if (btn) {
      btn.disabled = false;
      btn.innerText = "Ir";
    }
    if (thinkingBox) thinkingBox.classList.add("hidden");
  }
}

// ==========================================
// CARROSSEL PERTO DE VOCÊ & LISTA PRINCIPAL
// ==========================================
function renderNearbyCarousel() {
  const container = document.getElementById("nearby-carousel");
  if (!container) return;

  const sortedByDistance = [...RESTAURANTS].sort((a, b) => a.distanceKm - b.distanceKm);
  container.innerHTML = sortedByDistance.map(r => `
    <div onclick="openRestaurantDetail('${r.id}')" class="cursor-pointer shrink-0 w-36 rounded-2xl overflow-hidden border border-stone-200/80 shadow-2xs bg-white hover:shadow-sm transition relative">
      <div class="h-32 relative">
        <img src="${r.image}" alt="${r.name}" class="w-full h-full object-cover" />
        <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"></div>
        <span class="absolute top-2 left-2 bg-white/95 text-emerald-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-2xs flex items-center gap-1">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span> ${r.benefit.badgeText}
        </span>
        <div class="absolute bottom-2 left-2 right-2 text-white">
          <p class="text-xs font-extrabold leading-tight truncate">${r.name}</p>
          <p class="text-[10px] text-white/85">${r.distanceKm} km • ${r.neighborhood}</p>
        </div>
      </div>
    </div>
  `).join("");
}

function renderRestaurantList(list, intent = null) {
  const container = document.getElementById("restaurant-list");
  if (!container) return;

  const dayNames = { seg: "Segunda", ter: "Terça", qua: "Quarta", qui: "Quinta", sex: "Sexta", sab: "Sábado", dom: "Domingo" };
  const currentDay = document.getElementById("day-select")?.value || "sex";

  if (!list.length) {
    container.innerHTML = `
      <div class="text-center py-8 px-4 bg-stone-50 rounded-2xl border border-stone-200">
        <p class="text-sm font-extrabold text-ifood-dark">Nenhum restaurante encontrado para esse filtro</p>
        <p class="text-xs text-stone-500 mt-1">Tente outro dia da semana ou limpe a busca atual.</p>
        <button onclick="resetSearch()" class="mt-3 px-4 py-2 rounded-full bg-ifood-red text-white text-xs font-bold">Ver todos em SP</button>
      </div>
    `;
    return;
  }

  container.innerHTML = list.map((r, idx) => {
    const isBenefitValidToday = r.benefit.validDays.includes(currentDay);
    const stampPct = Math.round((r.stamps.current / r.stamps.total) * 100);
    const matchReason = r.matchReason || (intent ? `Combina com ${intent.occasion || "sua ocasião"} em ${r.neighborhood}` : `Ideal para ${r.occasions.slice(0, 2).join(" e ")}`);

    return `
      <article onclick="openRestaurantDetail('${r.id}')" class="cursor-pointer rounded-2xl border border-stone-200/90 bg-white overflow-hidden shadow-xs hover:shadow-md transition">
        <div class="relative h-36">
          <img src="${r.image}" alt="${r.name}" class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20"></div>

          <div class="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            ${idx === 0 && intent ? `<span class="bg-ifood-amber text-ifood-dark text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow-xs">★ Melhor Match IA</span>` : ""}
            <span class="${isBenefitValidToday ? "bg-emerald-600 text-white" : "bg-stone-800/90 text-stone-200"} text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow-xs">
              ${isBenefitValidToday ? `✓ ${r.benefit.badgeText}` : `Indisponível na ${dayNames[currentDay]}`}
            </span>
          </div>

          <span class="absolute top-2.5 right-2.5 bg-white/95 text-ifood-dark text-[11px] font-extrabold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1">
            ★ ${r.rating.toFixed(1)}
          </span>

          <div class="absolute bottom-2.5 left-3 right-3 text-white flex items-end justify-between">
            <div>
              <h3 class="text-sm font-extrabold leading-tight">${r.name}</h3>
              <p class="text-[11px] text-white/90">${r.cuisine} • ${r.neighborhood} (${r.distanceKm} km)</p>
            </div>
            <span class="text-[11px] font-bold bg-black/45 px-2 py-0.5 rounded-lg">${r.priceTier}</span>
          </div>
        </div>

        <div class="p-3 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <p class="text-[11px] font-semibold text-ifood-red flex items-center gap-1">
              <i data-lucide="sparkles" class="w-3 h-3 shrink-0"></i>
              <span>${matchReason}</span>
            </p>
            <span class="text-[10px] font-bold text-stone-500 shrink-0">Até ${r.capacityMax} lug.</span>
          </div>

          <!-- Cartela de Selos Comer Fora -->
          <div class="bg-stone-50 rounded-xl px-2.5 py-2 border border-stone-200/70 flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="w-5 h-5 rounded-full bg-ifood-red text-white text-[9px] font-extrabold flex items-center justify-center shrink-0">${r.stamps.current}/${r.stamps.total}</span>
              <span class="text-[11px] font-semibold text-stone-700 truncate">${r.stamps.reward}</span>
            </div>
            <div class="w-12 h-1.5 bg-stone-200 rounded-full overflow-hidden shrink-0">
              <div class="h-full bg-ifood-red rounded-full" style="width: ${stampPct}%"></div>
            </div>
          </div>

          <div class="flex items-center justify-between pt-0.5" onclick="event.stopPropagation()">
            <button onclick="addRestaurantToVote('${r.id}')" class="text-[11px] font-bold text-stone-600 hover:text-ifood-dark flex items-center gap-1">
              <i data-lucide="plus-circle" class="w-3.5 h-3.5 text-ifood-red"></i> Por na votação
            </button>
            <button onclick="openReserveModal('${r.id}')" class="text-[11px] font-extrabold bg-ifood-red hover:bg-ifood-darkred text-white px-3.5 py-1.5 rounded-full transition">
              Reservar mesa
            </button>
          </div>
        </div>
      </article>
    `;
  }).join("");

  lucide.createIcons();
}

// ==========================================
// MOTOR DE BUSCA POR OCASIÃO (GEMINI + FALLBACK)
// ==========================================
async function handleSearch() {
  const input = document.getElementById("search-input");
  const query = input.value.trim();

  if (!query) {
    resetSearch();
    return;
  }

  appState.lastQuery = query;
  setThinkingState(true);

  const t0 = performance.now();

  try {
    const response = await fetch(
      "https://mduardar.app.n8n.cloud/webhook/concierge-busca",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          query: query
        })
      }
    );

    if (!response.ok) {
      throw new Error(`Erro HTTP ${response.status}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error("O n8n não retornou success: true");
    }

    const intent = data.intent || {};

    const recommendations = Array.isArray(data.recommendations)
      ? data.recommendations
      : [];

    const rankedRestaurants = recommendations
      .map(rec => {
        const original = RESTAURANTS.find(r => r.id === rec.id);

        if (!original) return null;

        return {
          ...original,
          _score: rec.score || 0,
          matchReason:
            Array.isArray(rec.matchReasons) && rec.matchReasons.length
              ? `Match: ${rec.matchReasons.join(" • ")}`
              : "Recomendado pela IA para esta ocasião"
        };
      })
      .filter(Boolean);

    appState.filteredRestaurants = rankedRestaurants;

    const box = document.getElementById("ai-interpretation-box");
    const textEl = document.getElementById("ai-interpretation-text");

    if (box && textEl) {
      box.classList.remove("hidden");
      textEl.textContent =
        intent.summary ||
        "Encontramos opções compatíveis com sua busca.";
    }

    const resultsTitle = document.getElementById("results-title");

    if (resultsTitle) {
      resultsTitle.textContent =
        `Sugestões para você (${rankedRestaurants.length})`;
    }

    const latency = Math.max(
      0,
      Math.round(performance.now() - t0)
    );

    recordSearchMetric(
      intent.occasion || null,
      latency,
      false
    );

    renderRestaurantList(rankedRestaurants, intent);

  } catch (error) {
    console.error(
      "Erro ao consultar o concierge n8n:",
      error
    );

    const fallbackIntent =
      extractIntentDeterministically(query);

    const latency = Math.max(
      0,
      Math.round(performance.now() - t0)
    );

    recordSearchMetric(
      fallbackIntent.occasion,
      latency,
      true
    );

    applyIntentToRestaurants(
      fallbackIntent,
      query
    );

    showToast(
      "IA indisponível no momento. Usando busca local."
    );

  } finally {
    setThinkingState(false);
  }
}

async function callGeminiIntentExtractor(query, apiKey) {
  const prompt = `Você é o motor de busca semântica do iFood Comer Fora em São Paulo.
Extraia os parâmetros da busca do usuário em JSON estrito (sem markdown):
{
  "occasion": "Encontro" | "Happy Hour" | "Família" | "Aniversário" | "Amigos" | null,
  "partySize": number ou null,
  "neighborhood": "Pinheiros" | "Vila Madalena" | "Itaim Bibi" | "Paulista" | null,
  "vibe": "Intimista" | "Ao ar livre" | "Agitado" | "Tranquilo" | null,
  "dietary": "Vegetariano" | "Vegano" | "Sem Glúten" | "Sem álcool" | null,
  "summary": "frase curta e amigável em português explicando o filtro aplicado"
}
Busca do usuário: "${query}"`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.1, responseMimeType: "application/json" }
    })
  });

  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  return JSON.parse(rawText);
}

function extractIntentDeterministically(query) {
  const q = query.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  let occasion = null;
  if (q.includes("encontro") || q.includes("romantico") || q.includes("namorad") || q.includes("casal") || q.includes("2 pessoas")) occasion = "Encontro";
  else if (q.includes("happy") || q.includes("chopp") || q.includes("cerveja") || q.includes("galera") || q.includes("firma") || q.includes("bar")) occasion = "Happy Hour";
  else if (q.includes("familia") || q.includes("crianca") || q.includes("pais") || q.includes("brunch") || q.includes("almoco")) occasion = "Família";
  else if (q.includes("aniversario") || q.includes("comemorar")) occasion = "Aniversário";

  const numMatch = q.match(/(\d+)\s*(pessoas|lugares|amigos|convidados)?/);
  const partySize = numMatch ? parseInt(numMatch[1], 10) : (occasion === "Encontro" ? 2 : null);

  let neighborhood = null;
  if (q.includes("pinheiros")) neighborhood = "Pinheiros";
  else if (q.includes("madalena") || q.includes("vila mada")) neighborhood = "Vila Madalena";
  else if (q.includes("itaim")) neighborhood = "Itaim Bibi";
  else if (q.includes("paulista") || q.includes("jardins")) neighborhood = "Paulista";

  let vibe = null;
  if (q.includes("intimista") || q.includes("calmo") || q.includes("luz baixa") || q.includes("conversar")) vibe = "Intimista";
  else if (q.includes("ar livre") || q.includes("jardim") || q.includes("externa") || q.includes("rooftop")) vibe = "Ao ar livre";
  else if (q.includes("agitado") || q.includes("musica")) vibe = "Agitado";

  let dietary = null;
  if (q.includes("vegano")) dietary = "Vegano";
  else if (q.includes("vegetariano")) dietary = "Vegetariano";
  else if (q.includes("gluten")) dietary = "Sem Glúten";
  else if (q.includes("sem alcool")) dietary = "Sem álcool";

  const parts = [];
  if (occasion) parts.push(`ocasião ${occasion}`);
  if (partySize) parts.push(`mesa para ${partySize} pessoas`);
  if (neighborhood) parts.push(`região ${neighborhood}`);
  if (vibe) parts.push(`clima ${vibe.toLowerCase()}`);
  if (dietary) parts.push(`opção ${dietary.toLowerCase()}`);

  const summary = parts.length
    ? `Filtrei lugares em SP com ${parts.join(", ")}.`
    : `Mostrando os melhores restaurantes em SP com benefícios ativos para "${query}".`;

  return { occasion, partySize, neighborhood, vibe, dietary, summary };
}

function applyIntentToRestaurants(intent, rawQuery = "") {
  const currentDay = document.getElementById("day-select")?.value || "sex";
  const box = document.getElementById("ai-interpretation-box");
  const textEl = document.getElementById("ai-interpretation-text");

  if (box && textEl) {
    box.classList.remove("hidden");
    textEl.textContent = intent.summary;
  }

  const scored = RESTAURANTS.map(r => {
    let score = 0;
    const reasons = [];

    if (intent.occasion && r.occasions.includes(intent.occasion)) {
      score += 40;
      reasons.push(`ótimo para ${intent.occasion.toLowerCase()}`);
    }
    if (intent.partySize) {
      if (r.capacityMax >= intent.partySize) {
        score += 30;
        reasons.push(`comporta ${intent.partySize} pessoas`);
      } else {
        score -= 50;
      }
    }
    if (intent.neighborhood && r.neighborhood.toLowerCase() === intent.neighborhood.toLowerCase()) {
      score += 35;
      reasons.push(`em ${r.neighborhood}`);
    }
    if (intent.vibe && r.vibes.some(v => v.toLowerCase() === intent.vibe.toLowerCase())) {
      score += 25;
      reasons.push(`clima ${intent.vibe.toLowerCase()}`);
    }
    if (intent.dietary && r.dietary.some(d => d.toLowerCase().includes(intent.dietary.toLowerCase()))) {
      score += 25;
      reasons.push(`opções ${intent.dietary.toLowerCase()}`);
    }
    if (r.benefit.validDays.includes(currentDay)) {
      score += 15;
    }

    const qLower = rawQuery.toLowerCase();
    if (qLower && (r.name.toLowerCase().includes(qLower) || r.cuisine.toLowerCase().includes(qLower))) {
      score += 45;
    }

    return {
      ...r,
      _score: score,
      matchReason: reasons.length ? `Match: ${reasons.join(" • ")}` : `Benefício ${r.benefit.badgeText} em ${r.neighborhood}`
    };
  })
    .filter(r => !intent.partySize || r.capacityMax >= intent.partySize)
    .sort((a, b) => b._score - a._score || b.rating - a.rating);

  appState.filteredRestaurants = scored;
  document.getElementById("results-title").textContent = `Sugestões para você (${scored.length})`;
  renderRestaurantList(scored, intent);
}

function toggleChip(btn) {
  const type = btn.dataset.type;
  const val = btn.dataset.val;

  document.querySelectorAll(".chip-btn").forEach(b => {
    b.classList.remove("bg-ifood-red", "text-white");
    b.classList.add("bg-stone-100", "text-stone-700");
  });

  if (appState.activeChip && appState.activeChip.val === val) {
    appState.activeChip = null;
    resetSearch();
    return;
  }

  btn.classList.remove("bg-stone-100", "text-stone-700");
  btn.classList.add("bg-ifood-red", "text-white");
  appState.activeChip = { type, val };
  appState.activePromoCategory = null;

  const intent = {
    occasion: type === "occasion" ? val : null,
    vibe: type === "vibe" ? val : null,
    partySize: val === "Encontro" ? 2 : null,
    neighborhood: null,
    dietary: null,
    summary: `Mostrando lugares em SP ideais para ${val.toLowerCase()}.`
  };
  applyIntentToRestaurants(intent);
}

function filterByPromoCategory(category) {
  appState.activePromoCategory = category;
  appState.activeChip = null;
  const labels = {
    "2por1": "Leve 2, pague 1",
    "selos": "Junte Selos",
    "bebida": "Bebida Grátis",
    "entrada": "Entrada Grátis"
  };

  const filtered = RESTAURANTS.filter(r => r.benefit.category === category);
  appState.filteredRestaurants = filtered;

  const box = document.getElementById("ai-interpretation-box");
  const textEl = document.getElementById("ai-interpretation-text");
  if (box && textEl) {
    box.classList.remove("hidden");
    textEl.textContent = `Filtrando restaurantes parceiros com benefício "${labels[category] || category}".`;
  }

  document.getElementById("results-title").textContent = `${labels[category] || "Benefícios"} (${filtered.length})`;
  renderRestaurantList(filtered);
}

function reapplyCurrentFilters(showNotice = true) {
  if (appState.lastQuery) {
    handleSearch();
  } else if (appState.activeChip) {
    const { type, val } = appState.activeChip;
    applyIntentToRestaurants({
      occasion: type === "occasion" ? val : null,
      vibe: type === "vibe" ? val : null,
      partySize: val === "Encontro" ? 2 : null,
      summary: `Mostrando lugares em SP ideais para ${val.toLowerCase()}.`
    });
  } else if (appState.activePromoCategory) {
    filterByPromoCategory(appState.activePromoCategory);
  } else {
    appState.filteredRestaurants = [...RESTAURANTS];
    renderRestaurantList(RESTAURANTS);
  }
  if (showNotice) showToast("Disponibilidade atualizada para o dia escolhido");
}

function resetSearch() {
  appState.lastQuery = "";
  appState.activeChip = null;
  appState.activePromoCategory = null;
  const input = document.getElementById("search-input");
  if (input) input.value = "";
  const box = document.getElementById("ai-interpretation-box");
  if (box) box.classList.add("hidden");

  document.querySelectorAll(".chip-btn").forEach(b => {
    b.classList.remove("bg-ifood-red", "text-white");
    b.classList.add("bg-stone-100", "text-stone-700");
  });

  document.getElementById("results-title").textContent = "Recomendados para sua ocasião";
  appState.filteredRestaurants = [...RESTAURANTS];
  renderRestaurantList(RESTAURANTS);
}

// ==========================================
// MODAL DETALHES DO RESTAURANTE + AVALIAÇÃO REAL
// ==========================================
function openRestaurantDetail(id, tab = "beneficios") {
  const r = RESTAURANTS.find(item => item.id === id);
  if (!r) return;

  appState.currentDetailId = id;
  appState.currentDetailTab = tab;

  document.getElementById("detail-header-title").textContent = r.name;
  document.getElementById("detail-share-btn").onclick = () => addRestaurantToVote(r.id);
  document.getElementById("detail-btn-reserve").onclick = () => {
    closeModal("modal-details");
    openReserveModal(r.id);
  };
  document.getElementById("detail-btn-save").onclick = () => saveBenefitToWallet(r.id);

  switchDetailTab(tab);
  document.getElementById("modal-details").classList.remove("hidden");
  lucide.createIcons();
}

function switchDetailTab(tab) {
  appState.currentDetailTab = tab;
  ["beneficios", "sobre", "avaliacoes"].forEach(t => {
    const el = document.getElementById(`dtab-${t}`);
    if (!el) return;
    if (t === tab) {
      el.classList.add("border-ifood-dark", "text-ifood-dark");
      el.classList.remove("border-transparent", "text-stone-400");
    } else {
      el.classList.remove("border-ifood-dark", "text-ifood-dark");
      el.classList.add("border-transparent", "text-stone-400");
    }
  });

  const r = RESTAURANTS.find(item => item.id === appState.currentDetailId);
  const body = document.getElementById("detail-body");
  if (!r || !body) return;

  const dayMap = { seg: "Seg", ter: "Ter", qua: "Qua", qui: "Qui", sex: "Sex", sab: "Sáb", dom: "Dom" };
  const validDaysLabel = r.benefit.validDays.map(d => dayMap[d]).join(", ");

  if (tab === "beneficios") {
    body.innerHTML = `
      <div class="rounded-2xl overflow-hidden h-40 relative">
        <img src="${r.image}" alt="${r.name}" class="w-full h-full object-cover" />
        <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent"></div>
        <div class="absolute bottom-3 left-3 text-white">
          <span class="text-[10px] font-bold uppercase bg-ifood-red px-2 py-0.5 rounded-full">${r.cuisine}</span>
          <p class="text-xs mt-1 text-white/90">${r.neighborhood} • ${r.distanceKm} km • ${r.avgPrice}</p>
        </div>
      </div>

      <div class="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-1.5">
        <span class="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">Benefício Ativo no Salão</span>
        <h4 class="text-sm font-extrabold text-ifood-dark">${r.benefit.title}</h4>
        <p class="text-xs text-stone-600 leading-relaxed">${r.benefit.subtitle}</p>
        <p class="text-[11px] font-bold text-emerald-800 pt-1">Dias válidos: ${validDaysLabel}</p>
      </div>

      <div class="bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-extrabold text-ifood-dark">Cartela de Fidelidade</span>
          <span class="text-xs font-extrabold text-ifood-red">${r.stamps.current} de ${r.stamps.total} selos</span>
        </div>
        <p class="text-xs text-stone-600">${r.stamps.reward}</p>
        <div class="flex gap-2 pt-1">
          ${Array.from({ length: r.stamps.total }).map((_, i) => `
            <div class="w-8 h-8 rounded-full ${i < r.stamps.current ? "bg-ifood-red text-white" : "bg-stone-200 text-stone-400"} flex items-center justify-center text-[10px] font-extrabold">
              ${i < r.stamps.current ? "iF" : i + 1}
            </div>
          `).join("")}
        </div>
      </div>
    `;
  } else if (tab === "sobre") {
    body.innerHTML = `
      <div class="space-y-4">
        <div class="bg-stone-50 p-3.5 rounded-2xl border border-stone-200 space-y-2">
          <h4 class="text-xs font-extrabold text-ifood-dark">Endereço e Horário</h4>
          <p class="text-xs text-stone-600 flex items-center gap-2"><i data-lucide="map-pin" class="w-4 h-4 text-ifood-red shrink-0"></i> ${r.address}</p>
          <p class="text-xs text-stone-600 flex items-center gap-2"><i data-lucide="clock" class="w-4 h-4 text-ifood-red shrink-0"></i> ${r.hours}</p>
          <p class="text-xs text-stone-600 flex items-center gap-2"><i data-lucide="users" class="w-4 h-4 text-ifood-red shrink-0"></i> Capacidade para grupos de até <strong>${r.capacityMax} pessoas</strong></p>
        </div>

        <div>
          <h4 class="text-xs font-extrabold text-ifood-dark mb-2">Clima & Ocasiões</h4>
          <div class="flex flex-wrap gap-1.5">
            ${[...r.occasions, ...r.vibes].map(tag => `<span class="text-[11px] font-semibold bg-red-50 text-ifood-red px-2.5 py-1 rounded-full">${tag}</span>`).join("")}
          </div>
        </div>

        <div>
          <h4 class="text-xs font-extrabold text-ifood-dark mb-2">Opções Alimentares</h4>
          <div class="flex flex-wrap gap-1.5">
            ${r.dietary.map(d => `<span class="text-[11px] font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">✓ ${d}</span>`).join("")}
          </div>
        </div>

        <div>
          <h4 class="text-xs font-extrabold text-ifood-dark mb-2">Comodidades do Salão</h4>
          <div class="grid grid-cols-2 gap-2">
            ${r.amenities.map(a => `<div class="text-xs text-stone-700 bg-stone-50 px-3 py-2 rounded-xl border border-stone-200/70">• ${a}</div>`).join("")}
          </div>
        </div>
      </div>
    `;
  } else {
    body.innerHTML = `
      <div class="space-y-4">
        <div class="flex items-center justify-between bg-stone-50 p-3.5 rounded-2xl border border-stone-200">
          <div>
            <span class="text-2xl font-extrabold text-ifood-dark">${r.rating.toFixed(1)}</span>
            <span class="text-xs text-stone-500 block">${r.reviewCount} avaliações no salão</span>
          </div>
          <div class="text-amber-500 text-sm font-extrabold">★★★★★</div>
        </div>

        <form onsubmit="submitQuickReview(event, '${r.id}')" class="bg-red-50/50 border border-red-200/70 p-3.5 rounded-2xl space-y-2.5">
          <h4 class="text-xs font-extrabold text-ifood-dark">Deixe sua avaliação do salão</h4>
          <div class="grid grid-cols-3 gap-2">
            <input type="text" id="rev-author" required placeholder="Seu nome" class="col-span-2 text-xs bg-white border border-stone-200 rounded-xl px-2.5 py-2 focus:outline-none focus:border-ifood-red" />
            <select id="rev-rating" class="text-xs bg-white border border-stone-200 rounded-xl px-2 py-2 font-bold">
              <option value="5">5 ★</option>
              <option value="4">4 ★</option>
              <option value="3">3 ★</option>
            </select>
          </div>
          <input type="text" id="rev-text" required placeholder="Como foi o atendimento e o benefício?" class="w-full text-xs bg-white border border-stone-200 rounded-xl px-2.5 py-2 focus:outline-none focus:border-ifood-red" />
          <button type="submit" class="w-full py-2 rounded-xl bg-ifood-red text-white text-xs font-bold hover:bg-ifood-darkred transition">Publicar avaliação</button>
        </form>

        <div class="space-y-2.5">
          ${r.reviews.map(rev => `
            <div class="bg-white border border-stone-200 rounded-2xl p-3 space-y-1">
              <div class="flex items-center justify-between">
                <span class="text-xs font-extrabold text-ifood-dark">${rev.user}</span>
                <span class="text-[11px] font-bold text-amber-500">${"★".repeat(rev.rating)}</span>
              </div>
              <p class="text-xs text-stone-600 leading-relaxed">${rev.comment}</p>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }
  lucide.createIcons();
}

function submitQuickReview(e, restId) {
  e.preventDefault();
  const r = RESTAURANTS.find(item => item.id === restId);
  if (!r) return;
  const user = document.getElementById("rev-author").value.trim();
  const rating = parseInt(document.getElementById("rev-rating").value, 10);
  const comment = document.getElementById("rev-text").value.trim();

  r.reviews.unshift({ user, rating, comment });
  r.reviewCount += 1;
  showToast("Avaliação publicada!");
  switchDetailTab("avaliacoes");
}

// ==========================================
// MODAL MAPA INTERATIVO
// ==========================================
function openMapModal() {
  const pinsLayer = document.getElementById("map-pins-layer");
  const bottomCarousel = document.getElementById("map-bottom-carousel");

  pinsLayer.innerHTML = RESTAURANTS.map(r => `
    <button onclick="openRestaurantDetail('${r.id}')" style="left: ${r.coords.x}%; top: ${r.coords.y}%;" class="absolute -translate-x-1/2 -translate-y-1/2 bg-ifood-red text-white px-2.5 py-1 rounded-full text-[10px] font-extrabold shadow-md border-2 border-white hover:scale-110 transition flex items-center gap-1 whitespace-nowrap">
      <span>${r.name.split(" ")[0]}</span>
      <span class="bg-white text-ifood-red px-1 rounded-full text-[9px]">${r.rating}</span>
    </button>
  `).join("");

  bottomCarousel.innerHTML = RESTAURANTS.map(r => `
    <div onclick="closeModal('modal-map'); openRestaurantDetail('${r.id}');" class="cursor-pointer shrink-0 w-64 bg-white rounded-2xl p-2.5 shadow-lg border border-stone-200 flex gap-2.5 items-center">
      <img src="${r.image}" alt="${r.name}" class="w-16 h-16 rounded-xl object-cover shrink-0" />
      <div class="min-w-0">
        <span class="text-[9px] font-extrabold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full">${r.benefit.badgeText}</span>
        <h4 class="text-xs font-extrabold text-ifood-dark truncate mt-0.5">${r.name}</h4>
        <p class="text-[10px] text-stone-500">${r.neighborhood} • ${r.distanceKm} km</p>
      </div>
    </div>
  `).join("");

  document.getElementById("modal-map").classList.remove("hidden");
  lucide.createIcons();
}

// ==========================================
// RESERVAS & CARTEIRA DE BENEFÍCIOS
// ==========================================
function openReserveModal(id) {
  const r = RESTAURANTS.find(item => item.id === id);
  if (!r) return;
  document.getElementById("reserve-rest-id").value = r.id;
  document.getElementById("reserve-rest-name").textContent = r.name;
  document.getElementById("reserve-benefit-banner").textContent = `✓ ${r.benefit.title}`;

  // Reseta o formulário para uma nova reserva
  document.getElementById("reserve-form").classList.remove("hidden");
  document.getElementById("reserve-confirmed-box").classList.add("hidden");

  document.getElementById("modal-reserve").classList.remove("hidden");
  lucide.createIcons();
}

function submitReservation(e) {
  e.preventDefault();
  const id = document.getElementById("reserve-rest-id").value;
  const userName = document.getElementById("reserve-user-name").value.trim() || "Convidado";
  const datetime = document.getElementById("reserve-datetime").value.trim() || "Hoje";
  const guests = document.getElementById("reserve-guests").value;
  const r = RESTAURANTS.find(item => item.id === id);
  if (!r) return;

  const code = "CF-" + Math.floor(1000 + Math.random() * 9000);
  const summaryText = `${r.name} • ${datetime} • ${guests} pessoas • Titular: ${userName}. Benefício ativo: ${r.benefit.title}.`;

  appState.wallet.unshift({
    code,
    type: "Reserva Concluída",
    restaurantName: r.name,
    benefitTitle: r.benefit.title,
    details: `${datetime} • ${guests} pessoas • Titular: ${userName}`
  });
  localStorage.setItem("ifood_cf_wallet", JSON.stringify(appState.wallet));

  recordPartnerAction(userName, r.name, `Reserva Aceita (${guests} lug.) + ${r.benefit.badgeText}`, guests);
  updateBadges();

  // Mostra confirmação visual dentro do modal + toast "Reserva concluída!"
  document.getElementById("reserve-form").classList.add("hidden");
  document.getElementById("reserve-confirmed-code").textContent = `Reserva aceita • Código ${code}`;
  document.getElementById("reserve-confirmed-details").textContent = summaryText;
  document.getElementById("reserve-confirmed-box").classList.remove("hidden");
  lucide.createIcons();

  showToast("Reserva concluída!");
}

function saveBenefitToWallet(id) {
  const r = RESTAURANTS.find(item => item.id === id);
  if (!r) return;
  const code = "CUPOM-" + Math.floor(1000 + Math.random() * 9000);
  appState.wallet.unshift({
    code,
    type: "Benefício Salvo",
    restaurantName: r.name,
    benefitTitle: r.benefit.title,
    details: `Apresentar no salão • ${r.neighborhood}`
  });
  localStorage.setItem("ifood_cf_wallet", JSON.stringify(appState.wallet));
  recordPartnerAction("Cliente App", r.name, `Cupom ${r.benefit.badgeText}`, 2);
  updateBadges();
  closeModal("modal-details");
  showToast(`Benefício salvo na carteira (${code})!`);
}

function openMyWalletModal() {
  const listEl = document.getElementById("wallet-items-list");
  if (!appState.wallet.length) {
    listEl.innerHTML = `
      <div class="text-center py-8 text-stone-500">
        <p class="text-xs font-bold">Você ainda não salvou benefícios ou reservas.</p>
        <p class="text-[11px] mt-1">Explore o Comer Fora e ative um cupom para usar no salão!</p>
      </div>
    `;
  } else {
    listEl.innerHTML = appState.wallet.map(item => `
      <div class="border border-stone-200 rounded-2xl p-3.5 bg-stone-50 space-y-1.5">
        <div class="flex items-center justify-between">
          <span class="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">${item.type}</span>
          <span class="text-xs font-mono font-extrabold text-ifood-red">${item.code}</span>
        </div>
        <h4 class="text-sm font-extrabold text-ifood-dark">${item.restaurantName}</h4>
        <p class="text-xs font-semibold text-stone-700">${item.benefitTitle}</p>
        <p class="text-[11px] text-stone-500">${item.details}</p>
      </div>
    `).join("");
  }
  document.getElementById("modal-wallet").classList.remove("hidden");
  lucide.createIcons();
}

// ==========================================
// SUPABASE - VOTAÇÃO COMPARTILHÁVEL
// ==========================================

const SUPABASE_URL = "https://veuytcyeulklcajdoxap.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_z3TpEuc_EiyNGbwS_AEAxg_Idk4pdP8";

async function testSupabaseConnection() {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/polls?select=id,title&limit=1`, {
      method: "GET",
      headers: {
        "apikey": SUPABASE_PUBLISHABLE_KEY,
        "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Supabase ${response.status}: ${errorText}`);
    }

    const data = await response.json();

    console.log("✅ Supabase conectado:", data);
    return true;

  } catch (error) {
    console.error("❌ Erro Supabase:", error);
    return false;
  }
}

// ==========================================
// DECISÃO EM GRUPO (VOTAÇÃO + RESTRIÇÕES + URL)
// ==========================================
function startGroupVoteFromTop3() {
  createOrOpenGroupVote();
}

async function createOrOpenGroupVote() {
  if (appState.voteSession.pollId) {
    console.log(
      "📊 Abrindo votação existente:",
      appState.voteSession.pollId
    );

    await syncVotesFromSupabase();
    await openVoteModal();
    return;
  }

  const top3 = appState.filteredRestaurants
    .slice(0, 3)
    .map(r => r.id);

  if (!top3.length) {
    showToast("Nenhum restaurante disponível para criar a votação.");
    return;
  }

  appState.voteSession.candidates = top3;
  appState.voteSession.votes = [];
  saveVoteToStorage();

  try {
    const pollResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/polls`,
      {
        method: "POST",
        headers: {
          "apikey": SUPABASE_PUBLISHABLE_KEY,
          "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
          "Content-Type": "application/json",
          "Prefer": "return=representation"
        },
        body: JSON.stringify({
          title: "Escolha onde vamos comer",
          status: "open"
        })
      }
    );

    if (!pollResponse.ok) {
      const errorText = await pollResponse.text();
      throw new Error(
        `Erro ao criar votação: ${pollResponse.status} ${errorText}`
      );
    }

    const pollData = await pollResponse.json();
    const poll = pollData[0];

    if (!poll?.id) {
      throw new Error("O Supabase não retornou o ID da votação.");
    }

    const options = top3.map(restaurantId => ({
      poll_id: poll.id,
      restaurant_id: restaurantId
    }));

    const optionsResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/poll_options`,
      {
        method: "POST",
        headers: {
          "apikey": SUPABASE_PUBLISHABLE_KEY,
          "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
          "Content-Type": "application/json",
          "Prefer": "return=minimal"
        },
        body: JSON.stringify(options)
      }
    );

    if (!optionsResponse.ok) {
      const errorText = await optionsResponse.text();
      throw new Error(
        `Erro ao criar opções: ${optionsResponse.status} ${errorText}`
      );
    }

    appState.voteSession.pollId = poll.id;
    saveVoteToStorage();

    console.log("✅ Votação criada no Supabase:", poll.id);

    showToast("Votação criada! Agora você pode compartilhar.");

    await openVoteModal();

  } catch (error) {
    console.error(
      "❌ Erro ao criar votação compartilhável:",
      error
    );

    showToast("Não foi possível criar a votação online.");
    await openVoteModal();
  }
}

function addRestaurantToVote(id) {
  if (!appState.voteSession.candidates.includes(id)) {
    appState.voteSession.candidates.push(id);
    saveVoteToStorage();
    updateBadges();
    showToast("Adicionado à votação em grupo!");
  } else {
    openVoteModal();
  }
}

function removeRestaurantFromVote(id) {
  appState.voteSession.candidates = appState.voteSession.candidates.filter(cid => cid !== id);
  appState.voteSession.votes = appState.voteSession.votes.filter(v => v.restaurantId !== id);
  saveVoteToStorage();
  updateBadges();
  renderVoteOptions();
  showToast("Restaurante removido da votação");
}

async function refreshVoteResults() {
  try {
    await syncVotesFromSupabase();

    renderVoteOptions();
    updateBadges();

    console.log(
      "🔄 Resultados da votação atualizados:",
      appState.voteSession.pollId
    );

    showToast("Resultados atualizados!");

  } catch (error) {
    console.error(
      "❌ Erro ao atualizar resultados:",
      error
    );

    showToast("Não foi possível atualizar os resultados.");
  }
}

async function openVoteModal() {
  await syncVotesFromSupabase();
  renderVoteOptions();
  document.getElementById("modal-vote").classList.remove("hidden");
  lucide.createIcons();
}

async function syncVotesFromSupabase() {

  const pollId = appState.voteSession.pollId;

  if (!pollId) {
    return;
  }

  try {

    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/votes?poll_id=eq.${encodeURIComponent(pollId)}&select=option_id,voter_name,restriction`,
      {
        headers: {
          "apikey": SUPABASE_PUBLISHABLE_KEY,
          "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
        }
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `Erro ao carregar votos: ${response.status} ${errorText}`
      );
    }

    const votes = await response.json();

    // Precisamos descobrir a qual restaurante
    // pertence cada option_id.
    const optionsResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/poll_options?poll_id=eq.${encodeURIComponent(pollId)}&select=id,restaurant_id`,
      {
        headers: {
          "apikey": SUPABASE_PUBLISHABLE_KEY,
          "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
        }
      }
    );

    if (!optionsResponse.ok) {
      const errorText = await optionsResponse.text();

      throw new Error(
        `Erro ao carregar opções: ${optionsResponse.status} ${errorText}`
      );
    }

    const options = await optionsResponse.json();

    const optionRestaurantMap = {};

    options.forEach(option => {
      optionRestaurantMap[option.id] =
        option.restaurant_id;
    });

    // Converte os votos do Supabase para a estrutura
    // que a interface atual já utiliza.
    appState.voteSession.votes = votes
      .map((vote, index) => {

        const restaurantId =
          optionRestaurantMap[vote.option_id];

        if (!restaurantId) {
          return null;
        }

        return {
  voter: vote.voter_name || `Participante ${index + 1}`,
  restriction: vote.restriction || "Sem restrições",
  restaurantId: restaurantId
};

      })
      .filter(Boolean);

    saveVoteToStorage();

    console.log(
      `🔄 ${votes.length} voto(s) sincronizado(s) do Supabase`
    );

    return votes;

  } catch (error) {

    console.error(
      "❌ Erro ao sincronizar votos:",
      error
    );

    return [];
  }
}

function renderVoteOptions() {
  const container = document.getElementById("vote-options-list");
  if (!container) return;

  const candidates = appState.voteSession.candidates
    .map(id => RESTAURANTS.find(r => r.id === id))
    .filter(Boolean);

  if (!candidates.length) {
    container.innerHTML = `
      <div class="text-center py-8 px-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
        <p class="text-xs font-extrabold text-ifood-dark">Nenhum restaurante na votação</p>
        <p class="text-[11px] text-stone-500">Toque em "Por na votação" nos cards da lista para montar uma nova enquete.</p>
        <button onclick="startGroupVoteFromTop3()" class="mt-1 px-3.5 py-1.5 rounded-full bg-ifood-red text-white text-[11px] font-bold">
          Carregar Top 3 novamente
        </button>
      </div>
    `;
    return;
  }

  const activeRestrictions = [...new Set(
    appState.voteSession.votes
      .map(v => v.restriction)
      .filter(r => r && r !== "Sem restrições")
  )];

  let alertBanner = "";
  if (activeRestrictions.length > 0) {
    alertBanner = `
      <div class="bg-amber-50 border border-amber-200 rounded-2xl p-2.5 text-[11px] text-amber-900">
        <strong>Restrições do grupo:</strong> ${activeRestrictions.join(", ")}. Veja o selo de compatibilidade abaixo:
      </div>
    `;
  }

  container.innerHTML = alertBanner + candidates.map(r => {
    const votesForThis = appState.voteSession.votes.filter(v => v.restaurantId === r.id);
    const meetsAllRestrictions = activeRestrictions.every(rest => {
      if (rest.includes("Vegetariano") || rest.includes("Vegano")) return r.dietary.includes("Vegetariano") || r.dietary.includes("Vegano");
      if (rest.includes("Glúten")) return r.dietary.includes("Sem Glúten");
      if (rest.includes("álcool")) return r.dietary.includes("Sem álcool");
      return true;
    });

    return `
      <div class="relative border border-stone-200 rounded-2xl p-3 bg-white space-y-2">
        <button onclick="removeRestaurantFromVote('${r.id}')" title="Remover opção" class="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-stone-100 hover:bg-red-100 text-stone-500 hover:text-ifood-red border border-stone-200 flex items-center justify-center shadow-2xs transition">
          <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>

        <div class="flex items-start justify-between gap-2 pr-3">
          <div>
            <h4 class="text-xs font-extrabold text-ifood-dark">${r.name}</h4>
            <p class="text-[11px] text-stone-500">${r.neighborhood} • ${r.benefit.badgeText}</p>
            ${activeRestrictions.length > 0 ? `
              <span class="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${meetsAllRestrictions ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-ifood-red"}">
                ${meetsAllRestrictions ? "✓ Atende às restrições do grupo" : "⚠ Poucas opções para restrições"}
              </span>
            ` : ""}
          </div>
          <button onclick="castGroupVote('${r.id}')" class="px-3 py-1.5 rounded-full bg-ifood-red hover:bg-ifood-darkred text-white text-[11px] font-bold shrink-0">
            Votar (${votesForThis.length})
          </button>
        </div>

        ${votesForThis.length ? `
          <div class="flex flex-wrap gap-1 pt-1 border-t border-stone-100">
            ${votesForThis.map(v => `<span class="text-[10px] bg-stone-100 text-stone-700 px-2 py-0.5 rounded-full font-medium">${v.voter} (${v.restriction})</span>`).join("")}
          </div>
        ` : ""}
      </div>
    `;
  }).join("");

  lucide.createIcons();
}

async function castGroupVote(restaurantId) {

  const pollId = appState.voteSession.pollId;

  if (!pollId) {
    showToast("Esta votação ainda não está conectada.");
    return;
  }

  const voterInput = document.getElementById("voter-name");
  const restSelect = document.getElementById("voter-restriction");

  const voter =
    voterInput?.value.trim() || "Convidado";

  const restriction =
    restSelect?.value || "Sem restrições";

  try {

    // 1. Descobre o option_id correspondente ao restaurante
    const optionResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/poll_options?poll_id=eq.${encodeURIComponent(pollId)}&restaurant_id=eq.${encodeURIComponent(restaurantId)}&select=id`,
      {
        headers: {
          "apikey": SUPABASE_PUBLISHABLE_KEY,
          "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
        }
      }
    );

    if (!optionResponse.ok) {
      const errorText = await optionResponse.text();
      throw new Error(
        `Erro ao localizar opção: ${optionResponse.status} ${errorText}`
      );
    }

    const options = await optionResponse.json();

    if (!options.length) {
      throw new Error(
        "Restaurante não encontrado nesta votação."
      );
    }

    const optionId = options[0].id;

    // 2. Gera/recupera identificador deste navegador
    let voterToken =
      localStorage.getItem(`ifood_cf_voter_${pollId}`);

    if (!voterToken) {
      voterToken =
        window.crypto?.randomUUID?.() ||
        `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      localStorage.setItem(
        `ifood_cf_voter_${pollId}`,
        voterToken
      );
    }

    // 3. Registra o voto no Supabase
    const voteResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/votes`,
      {
        method: "POST",
        headers: {
          "apikey": SUPABASE_PUBLISHABLE_KEY,
          "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
          "Content-Type": "application/json",
          "Prefer": "return=representation"
        },
        body: JSON.stringify({
  poll_id: pollId,
  option_id: optionId,
  voter_token: voterToken,
  voter_name: voter,
  restriction: restriction
})

      }
    );

    if (!voteResponse.ok) {

      const errorText = await voteResponse.text();

      // Código PostgreSQL 23505 = violação de unique constraint.
      // Nossa tabela permite 1 voto por voter_token em cada poll.
      if (
        voteResponse.status === 409 ||
        errorText.includes("23505")
      ) {
        showToast(
          "Você já votou nesta votação."
        );
        return;
      }

      throw new Error(
        `Erro ao registrar voto: ${voteResponse.status} ${errorText}`
      );
    }

    // 4. Mantém compatibilidade com a interface atual
    appState.voteSession.votes =
      appState.voteSession.votes || [];

    appState.voteSession.votes =
      appState.voteSession.votes.filter(
        v =>
          v.voter.toLowerCase() !==
          voter.toLowerCase()
      );

    appState.voteSession.votes.push({
      voter,
      restriction,
      restaurantId
    });

    saveVoteToStorage();

    // 5. Atualiza a interface
    updateBadges();
    renderVoteOptions();

    console.log(
      "✅ Voto registrado no Supabase:",
      {
        pollId,
        restaurantId,
        voter
      }
    );

    showToast(`Voto de ${voter} registrado!`);

  } catch (error) {

    console.error(
      "❌ Erro ao registrar voto:",
      error
    );

    showToast(
      "Não foi possível registrar o voto."
    );
  }
}

async function copyShareVoteLink() {

  const pollId = appState.voteSession.pollId;

  if (!pollId) {
    showToast("Crie a votação antes de compartilhar.");
    return;
  }

  const url =
    `${window.location.origin}${window.location.pathname}?poll=${encodeURIComponent(pollId)}`;

  try {

    await navigator.clipboard.writeText(url);

    const lbl = document.getElementById("copy-link-label");

    if (lbl) {
      lbl.textContent = "Link copiado! Envie no WhatsApp";
    }
      

    console.log("🔗 Link da votação:", url);

    showToast("Link da votação copiado!");

  } catch (error) {

    console.error("Erro ao copiar link:", error);

    // Fallback caso o navegador bloqueie clipboard
    window.prompt(
      "Copie o link da votação:",
      url
    );
  }
}

function saveVoteToStorage() {
  localStorage.setItem("ifood_cf_vote", JSON.stringify(appState.voteSession));
}

async function loadVoteFromUrlOrStorage() {

  const params = new URLSearchParams(window.location.search);

  const pollId = params.get("poll");

  // ==========================================
  // VOTAÇÃO COMPARTILHADA VIA SUPABASE
  // ==========================================

  if (pollId) {

    try {

      // 1. Busca a votação
      const pollResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/polls?id=eq.${encodeURIComponent(pollId)}&select=*`,
        {
          headers: {
            "apikey": SUPABASE_PUBLISHABLE_KEY,
            "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
          }
        }
      );

      if (!pollResponse.ok) {
        const errorText = await pollResponse.text();
        throw new Error(
          `Erro ao carregar votação: ${pollResponse.status} ${errorText}`
        );
      }

      const polls = await pollResponse.json();

      if (!polls.length) {
        throw new Error("Votação não encontrada.");
      }

      const poll = polls[0];

      // 2. Busca os restaurantes participantes
      const optionsResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/poll_options?poll_id=eq.${encodeURIComponent(pollId)}&select=*`,
        {
          headers: {
            "apikey": SUPABASE_PUBLISHABLE_KEY,
            "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
          }
        }
      );

      if (!optionsResponse.ok) {
        const errorText = await optionsResponse.text();
        throw new Error(
          `Erro ao carregar opções: ${optionsResponse.status} ${errorText}`
        );
      }

      const options = await optionsResponse.json();

      // 3. Converte dados online para o formato
      // que sua interface atual já utiliza
      appState.voteSession = {
        ...appState.voteSession,
        pollId: poll.id,
        candidates: options.map(
          option => option.restaurant_id
        )
      };

      saveVoteToStorage();

      console.log(
        "✅ Votação compartilhada carregada:",
        {
          poll,
          options
        }
      );

      // Mantém o comportamento visual existente
      enterComerFora();

      setTimeout(() => {
        openVoteModal();
      }, 250);

      return;

    } catch (error) {

      console.error(
        "❌ Erro ao carregar votação compartilhada:",
        error
      );

      showToast(
        "Não foi possível carregar esta votação."
      );

      return;
    }
  }

  // ==========================================
  // FALLBACK LOCAL
  // ==========================================

  try {

    const saved = localStorage.getItem("ifood_cf_vote");

    if (saved) {
      appState.voteSession = JSON.parse(saved);
    }

  } catch (error) {

    console.warn(
      "Não foi possível restaurar a votação local:",
      error
    );
  }
}

// ==========================================
// PAINEL B2B PARCEIRO & CONFIGURAÇÃO MOTOR IA
// ==========================================
function recordSearchMetric(occasion, latency, usedFallback) {
  appState.metrics.searches = (Number(appState.metrics.searches) || 0) + 1;
  appState.metrics.lastLatency = Number(latency) || 640;
  appState.metrics.usingFallback = Boolean(usedFallback);
  if (occasion) {
    appState.metrics.occasionCounts[occasion] = (Number(appState.metrics.occasionCounts[occasion]) || 0) + 1;
  }
  localStorage.setItem("ifood_cf_metrics", JSON.stringify(appState.metrics));
}

function recordPartnerAction(user, restaurant, type, guests) {
  appState.metrics.actions = (Number(appState.metrics.actions) || 0) + 1;
  appState.metrics.activities.unshift({
    id: "ACT-" + Math.floor(100 + Math.random() * 900),
    user,
    restaurant,
    type,
    guests,
    time: "Agora mesmo"
  });
  localStorage.setItem("ifood_cf_metrics", JSON.stringify(appState.metrics));
}

function changePartnerRestaurant() {
  const sel = document.getElementById("partner-rest-select");
  if (sel && PARTNER_RESTAURANT_PROFILES[sel.value]) {
    appState.partnerSelectedId = sel.value;
    renderPartnerDashboard();
  }
}

function toggleDemandOccasions() {

  appState.showAllOccasions =
    !appState.showAllOccasions;

  renderPartnerDashboard();
}

function renderPartnerDashboard() {
  const m = appState.metrics;
  const profile = PARTNER_RESTAURANT_PROFILES[appState.partnerSelectedId] || PARTNER_RESTAURANT_PROFILES["osteria-nonna"];

  const sel = document.getElementById("partner-rest-select");
  if (sel) sel.value = appState.partnerSelectedId;

  document.getElementById("partner-rest-subtitle").textContent = profile.subtitle;

  const extraActions = Math.max(0, (Number(m.actions) || 12) - 12);
  document.getElementById("kpi-occupancy").textContent = `${Math.min(100, profile.occupancyPct + extraActions)}%`;
  document.getElementById("kpi-occupancy-sub").textContent = `${Math.min(profile.seatsTotal, profile.seatsOccupied + extraActions)} / ${profile.seatsTotal} lugares hoje`;
  document.getElementById("kpi-revenue").textContent = profile.estimatedRevenue;
  document.getElementById("kpi-coupons").textContent = `${profile.couponsRedeemed + extraActions}`;
  document.getElementById("kpi-retention").textContent = profile.retentionRate;

  const searchesNum = Number(m.searches) || 42;
  const actionsNum = Number(m.actions) || 12;
  const latencyNum = Number(m.lastLatency) || 640;

  const searchesEl = document.getElementById("kpi-searches");
if (searchesEl) {
  searchesEl.textContent = `${searchesNum} buscas`;
}

const conv = ((actionsNum / Math.max(1, searchesNum)) * 100).toFixed(1);

const conversionEl = document.getElementById("kpi-conversion");
if (conversionEl) {
  conversionEl.textContent = `${conv}% Busca → Ação`;
}

const latencyEl = document.getElementById("kpi-latency");
if (latencyEl) {
  latencyEl.textContent = `${latencyNum}ms`;
}
  const statusEl = document.getElementById("kpi-fallback-status");

if (statusEl) {
  statusEl.textContent =
    m.usingFallback
      ? "Fallback Local"
      : "Gemini via n8n";
}

  document.getElementById("hourly-bars").innerHTML = profile.hourly.map(h => `
    <div class="space-y-1">
      <div class="flex justify-between text-[11px] font-bold">
        <span class="text-stone-700">${h.label}</span>
        <span class="text-ifood-dark">${h.pct}%</span>
      </div>
      <div class="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
        <div class="h-full bg-emerald-600 rounded-full" style="width: ${h.pct}%"></div>
      </div>
    </div>
  `).join("");

 const demandEntries = Object.entries(m.occasionCounts)
  .sort((a, b) => b[1] - a[1]);

const maxVal = Math.max(
  ...demandEntries.map(([, count]) => count),
  1
);

const visibleDemandEntries = appState.showAllOccasions
  ? demandEntries
  : demandEntries.slice(0, 5);

document.getElementById("demand-bars").innerHTML =
  visibleDemandEntries
    .map(([occ, count]) => {

      const pct = Math.round((count / maxVal) * 100);

      return `
        <div class="space-y-1">
          <div class="flex justify-between text-[11px] font-bold">
            <span>${occ}</span>
            <span class="text-stone-500">${count} buscas</span>
          </div>

          <div class="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
            <div
              class="h-full bg-ifood-red rounded-full"
              style="width: ${pct}%"
            ></div>
          </div>
        </div>
      `;
    })
    .join("");

const demandMoreBtn =
  document.getElementById("demand-see-more");

if (demandMoreBtn) {

  if (demandEntries.length > 5) {

    demandMoreBtn.classList.remove("hidden");

    demandMoreBtn.textContent =
      appState.showAllOccasions
        ? "Ver menos"
        : `Ver mais (${demandEntries.length - 5})`;

  } else {

    demandMoreBtn.classList.add("hidden");
  }
}

  document.getElementById("partner-activity-list").innerHTML = m.activities.map(act => `
    <div class="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 border border-stone-200/70 text-xs">
      <div>
        <p class="font-extrabold text-ifood-dark">${act.restaurant}</p>
        <p class="text-[11px] text-stone-500">${act.user} • ${act.type}</p>
      </div>
      <span class="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">${act.time}</span>
    </div>
  `).join("");

  lucide.createIcons();
}

function clearDemoData() {
  localStorage.removeItem("ifood_cf_metrics");
  localStorage.removeItem("ifood_cf_wallet");
  appState.metrics = JSON.parse(JSON.stringify(DEFAULT_METRICS));
  appState.wallet = [];
  updateBadges();
  renderPartnerDashboard();
  showToast("Dados de demonstração resetados");
}

function openApiModal() {
  const input = document.getElementById("gemini-api-key-input");
  if (input) input.value = localStorage.getItem("ifood_gemini_api_key") || "";
  document.getElementById("modal-api").classList.remove("hidden");
  lucide.createIcons();
}

function saveGeminiKey() {
  const key = document.getElementById("gemini-api-key-input").value.trim();
  if (key) {
    localStorage.setItem("ifood_gemini_api_key", key);
    showToast("Gemini API ativada no simulador!");
  }
  closeModal("modal-api");
  if (appState.currentView === "partner") renderPartnerDashboard();
}

function removeGeminiKey() {
  localStorage.removeItem("ifood_gemini_api_key");
  showToast("Modo Fallback Determinístico ativo");
  closeModal("modal-api");
  if (appState.currentView === "partner") renderPartnerDashboard();
}

// ==========================================
// UTILITÁRIOS
// ==========================================
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add("hidden");
}

function updateBadges() {
  const voteBadge = document.getElementById("vote-badge");
  const totalVotes = appState.voteSession.votes.length;
  if (voteBadge) {
    voteBadge.textContent = totalVotes;
    voteBadge.classList.toggle("hidden", totalVotes === 0);
  }

  const walletBadge = document.getElementById("wallet-badge-nav");
  if (walletBadge) {
    walletBadge.textContent = appState.wallet.length;
    walletBadge.classList.toggle("hidden", appState.wallet.length === 0);
  }
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.add("hidden"), 2600);
}
