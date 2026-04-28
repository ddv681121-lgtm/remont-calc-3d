// Main application controller
import { initScene, applyMaterial, setAddOns, setView, rebuildStudio } from './scene.js';
import {
    FLOOR_MATERIALS, WALL_MATERIALS, CEILING_MATERIALS, ENGINEERING,
    DEFAULT_SELECTION, STUDIO, setStudioArea,
} from './materials.js';
import { calculate, formatRub, formatRubFull, formatDays } from './pricing.js';
import { askAI, mergeAIIntoSelection, loadSettings, saveSettings } from './ai.js';

const $ = (id) => document.getElementById(id);
const state = {
    selection: { ...DEFAULT_SELECTION },
    chatHistory: [],
    isThinking: false,
    area: 30,
};

// === Material picker ===
const PICKER_DICTS = {
    floor: FLOOR_MATERIALS,
    walls: WALL_MATERIALS,
    ceiling: CEILING_MATERIALS,
    engineering: ENGINEERING,
};
const PICKER_TITLES = {
    floor: 'Покрытие пола',
    walls: 'Отделка стен',
    ceiling: 'Потолок',
    engineering: 'Инженерия',
};

function openPicker(surface, screenPos) {
    const overlay = $('picker');
    overlay.classList.remove('hidden');
    const dict = surface === 'engineering' ? ENGINEERING : PICKER_DICTS[surface];
    if (!dict) return;
    const isMulti = surface === 'engineering';

    const items = Object.entries(dict).map(([id, m]) => {
        const selected = isMulti
            ? state.selection.addOns.includes(id)
            : state.selection[surface] === id;
        return `
            <button class="picker-item ${selected ? 'selected' : ''}" data-id="${id}">
                <div class="picker-item-icon">${m.emoji || '•'}</div>
                <div class="picker-item-body">
                    <div class="picker-item-name">${m.name}</div>
                    <div class="picker-item-sub">${m.sub}</div>
                </div>
                <div class="picker-item-price">${m.pricePerM2 ? formatRub(m.pricePerM2) + '/м²' : pricingShort(m.pricing)}</div>
            </button>
        `;
    }).join('');

    overlay.innerHTML = `
        <div class="picker-card" style="left:${screenPos.x}px; top:${screenPos.y}px;">
            <div class="picker-head">
                <span>${PICKER_TITLES[surface]}</span>
                <button id="picker-close" class="icon-btn-sm" aria-label="Закрыть">✕</button>
            </div>
            <div class="picker-list">${items}</div>
            ${isMulti ? '<div class="picker-foot">Можно выбрать несколько</div>' : ''}
        </div>
    `;

    requestAnimationFrame(() => {
        const card = overlay.querySelector('.picker-card');
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const vw = window.innerWidth, vh = window.innerHeight;
        if (rect.right > vw - 10) card.style.left = (vw - rect.width - 10) + 'px';
        if (rect.bottom > vh - 10) card.style.top = (vh - rect.height - 10) + 'px';
        if (rect.left < 10) card.style.left = '10px';
    });

    $('picker-close').addEventListener('click', closePicker);
    overlay.querySelectorAll('.picker-item').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.id;
            if (isMulti) {
                const idx = state.selection.addOns.indexOf(id);
                if (idx >= 0) state.selection.addOns.splice(idx, 1);
                else state.selection.addOns.push(id);
                applySelection();
                openPicker(surface, screenPos);
            } else {
                state.selection[surface] = id;
                applySelection();
                pushSystemNote(`Обновил ${surfaceLabelGenitive(surface)}: ${dict[id].name}.`);
                closePicker();
            }
        });
    });
}

function pricingShort(p) {
    if (!p) return '';
    if (p.type === 'fixed') return formatRub(p.value);
    if (p.type === 'floor_per_m2') return formatRub(p.value) + '/м² пола';
    if (p.type === 'walls_ceiling_per_m2') return formatRub(p.value) + '/м² поверх.';
    return '';
}

function surfaceLabelGenitive(s) {
    return s === 'floor' ? 'покрытие пола'
         : s === 'walls' ? 'отделку стен'
         : s === 'ceiling' ? 'потолок'
         : 'инженерию';
}

function closePicker() { $('picker').classList.add('hidden'); $('picker').innerHTML = ''; }

// === Apply current state to UI + 3D ===

function applySelection() {
    applyMaterial('floor', state.selection.floor);
    applyMaterial('walls', state.selection.walls);
    applyMaterial('ceiling', state.selection.ceiling);
    setAddOns(state.selection.addOns);
    renderRightPanel();
}

function animateNumber(el, fromText, toValue, formatter) {
    const fromMatch = fromText.match(/[\d.,]+/);
    const fromValue = fromMatch ? parseFloat(fromMatch[0].replace(',', '.').replace(/[^\d.]/g, '')) : 0;
    const target = toValue;
    const duration = 320;
    const start = performance.now();
    function step(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const v = fromValue + (target - fromValue) * eased;
        el.textContent = formatter(v);
        if (t < 1) requestAnimationFrame(step);
        else el.textContent = formatter(target);
    }
    requestAnimationFrame(step);
}

function renderRightPanel() {
    const calc = calculate(state.selection);

    animateNumber($('price-low'),  $('price-low').textContent,  calc.low,  formatRub);
    animateNumber($('price-high'), $('price-high').textContent, calc.high, formatRub);

    $('price-permeter').textContent = `${calc.lowPerM2.toLocaleString('ru-RU')}–${calc.highPerM2.toLocaleString('ru-RU')} ₽/м²`;
    $('price-days').textContent = formatDays(calc.days);
    $('price-area').textContent = `${calc.areas.floor.toFixed(1)} м² · ${STUDIO.width}×${STUDIO.depth} м`;

    const avatar = $('avatar');
    avatar.textContent = `${calc.avatar.name} · ${calc.avatar.segment}`;
    avatar.style.background = calc.avatar.color + '22';
    avatar.style.color = calc.avatar.color;
    avatar.style.borderColor = calc.avatar.color + '60';
    avatar.style.boxShadow = `0 0 16px ${calc.avatar.color}30`;

    $('spec-floor').textContent = calc.selection.floor;
    $('spec-walls').textContent = calc.selection.walls;
    $('spec-ceiling').textContent = calc.selection.ceiling;

    const addEl = $('spec-addons');
    if (calc.addOns.length === 0) {
        addEl.innerHTML = '<span class="spec-empty">— ничего не выбрано</span>';
    } else {
        addEl.innerHTML = calc.addOns.map(a =>
            `<span class="chip">${a.name} · ${formatRub(a.cost)}</span>`
        ).join(' ');
    }

    const total = calc.subtotal;
    const works = Math.round(calc.breakdown.works / total * 100);
    const rough = Math.round(calc.breakdown.rough / total * 100);
    const finish = 100 - works - rough;
    $('bar-works').style.flex = works;
    $('bar-rough').style.flex = rough;
    $('bar-finish').style.flex = finish;
    $('bar-works').textContent = `${works}%`;
    $('bar-rough').textContent = `${rough}%`;
    $('bar-finish').textContent = `${finish}%`;

    $('breakdown-works').textContent = formatRubFull(calc.breakdown.works);
    $('breakdown-rough').textContent = formatRubFull(calc.breakdown.rough);
    $('breakdown-finish').textContent = formatRubFull(calc.breakdown.finish);
}

// === Chat ===

function pushChatBubble(role, text, opts = {}) {
    const list = $('chat-list');
    const wrap = document.createElement('div');
    wrap.className = `bubble bubble-${role}`;
    if (opts.system) wrap.className += ' bubble-system';
    wrap.innerHTML = `
        ${role === 'bot' ? '<div class="bubble-avatar">AI</div>' : ''}
        <div class="bubble-body">${escapeHtml(text)}</div>
    `;
    list.appendChild(wrap);
    list.scrollTop = list.scrollHeight;
}

function pushSystemNote(text) {
    const list = $('chat-list');
    const el = document.createElement('div');
    el.className = 'system-note';
    el.textContent = text;
    list.appendChild(el);
    list.scrollTop = list.scrollHeight;
}

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);
}

async function handleUserMessage(text) {
    if (!text || state.isThinking) return;
    pushChatBubble('user', text);
    state.chatHistory.push({ role: 'user', content: text });

    state.isThinking = true;
    const typing = document.createElement('div');
    typing.id = 'typing';
    typing.className = 'bubble bubble-bot';
    typing.innerHTML = '<div class="bubble-avatar">AI</div><div class="bubble-body"><span class="dots"><span></span><span></span><span></span></span></div>';
    $('chat-list').appendChild(typing);
    $('chat-list').scrollTop = $('chat-list').scrollHeight;

    try {
        const resp = await askAI(text, state.chatHistory);
        typing.remove();

        const before = JSON.stringify(state.selection);
        state.selection = mergeAIIntoSelection(state.selection, resp);
        const after = JSON.stringify(state.selection);
        if (before !== after) applySelection();

        pushChatBubble('bot', resp.reply_to_user);
        state.chatHistory.push({ role: 'assistant', content: resp.reply_to_user });
    } catch (err) {
        typing.remove();
        if (err.message === 'NO_KEY') {
            openSettings();
            pushChatBubble('bot', 'Сначала введите API-ключ Neuroapi (значок ⚙️ справа от поля ввода).', { system: true });
        } else {
            pushChatBubble('bot', `Ошибка: ${err.message}`, { system: true });
        }
    } finally {
        state.isThinking = false;
        $('chat-input').disabled = false;
        $('chat-send').disabled = false;
        $('chat-input').focus();
    }
}

// === Settings ===

function openSettings() {
    const s = loadSettings();
    $('settings-modal').classList.remove('hidden');
    $('s-key').value = s.apiKey;
    $('s-model').value = s.model;
}

function closeSettings() { $('settings-modal').classList.add('hidden'); }

function saveSettingsForm() {
    saveSettings({
        apiKey: $('s-key').value.trim(),
        model: $('s-model').value || 'gpt-4o-mini',
    });
    closeSettings();
}

// === Lead ===

function openLeadModal() {
    $('lead-modal').classList.remove('hidden');
    const calc = calculate(state.selection);
    $('lead-summary').innerHTML = `
        <div class="lead-line"><span>Стоимость:</span><strong>${formatRub(calc.low)} – ${formatRub(calc.high)}</strong></div>
        <div class="lead-line"><span>Срок:</span><strong>${formatDays(calc.days)}</strong></div>
        <div class="lead-line"><span>Сегмент:</span><strong>${calc.avatar.name} · ${calc.avatar.segment}</strong></div>
        <div class="lead-line"><span>Площадь:</span><strong>${calc.areas.floor.toFixed(1)} м²</strong></div>
    `;
}

function closeLeadModal() { $('lead-modal').classList.add('hidden'); }

function submitLead(e) {
    e.preventDefault();
    const name = $('lead-name').value.trim();
    const phone = $('lead-phone').value.trim();
    if (!name || phone.replace(/\D/g, '').length < 10) {
        $('lead-error').textContent = 'Введите имя и корректный телефон';
        return;
    }
    const calc = calculate(state.selection);
    const lead = {
        id: 'lead-' + Date.now(),
        timestamp: new Date().toISOString(),
        name, phone, area: state.area,
        selection: state.selection,
        result: calc,
    };
    try {
        const all = JSON.parse(localStorage.getItem('rpkm3d-leads') || '[]');
        all.unshift(lead);
        localStorage.setItem('rpkm3d-leads', JSON.stringify(all));
    } catch {}
    $('lead-form').style.display = 'none';
    $('lead-success').classList.remove('hidden');
    $('lead-success-id').textContent = lead.id.slice(-6).toUpperCase();
}

// === Area / room size ===

function changeArea(area) {
    state.area = area;
    setStudioArea(area);
    rebuildStudio();
    // re-apply current materials (rebuild reset them to defaults? no, scene keeps currentSelection)
    applyMaterial('floor', state.selection.floor);
    applyMaterial('walls', state.selection.walls);
    applyMaterial('ceiling', state.selection.ceiling);
    renderRightPanel();
    $('area-display').textContent = `${area} м²`;
}

// === View toggle ===

function setActiveView(mode) {
    setView(mode);
    document.querySelectorAll('.tool-btn-view').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === mode);
    });
    $('scene-container').dataset.view = mode;
}

// === Init ===

function init() {
    initScene({
        onClick: (surface, screenPos) => openPicker(surface, screenPos),
    });

    applySelection();

    // Chat
    const sendMsg = () => {
        const inp = $('chat-input');
        const text = inp.value.trim();
        if (!text || state.isThinking) return;
        inp.value = '';
        $('chat-input').disabled = true;
        $('chat-send').disabled = true;
        handleUserMessage(text);
    };
    $('chat-send').addEventListener('click', sendMsg);
    $('chat-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); }
    });

    // Engineering button
    $('btn-engineering').addEventListener('click', () => {
        const r = $('btn-engineering').getBoundingClientRect();
        openPicker('engineering', { x: r.left, y: r.bottom + 6 });
    });

    // View toggles
    $('btn-iso').addEventListener('click', () => setActiveView('iso'));
    $('btn-plan').addEventListener('click', () => setActiveView('plan'));

    // Area slider
    const areaInput = $('area-slider');
    const areaNum = $('area-number');
    const onArea = (v) => {
        const a = Math.max(20, Math.min(150, parseInt(v) || 30));
        areaInput.value = a;
        areaNum.value = a;
        $('area-display').textContent = `${a} м²`;
        changeArea(a);
    };
    areaInput.addEventListener('input', (e) => {
        const a = parseInt(e.target.value);
        areaNum.value = a;
        $('area-display').textContent = `${a} м²`;
    });
    areaInput.addEventListener('change', (e) => onArea(e.target.value));
    areaNum.addEventListener('change', (e) => onArea(e.target.value));

    // Settings
    $('btn-settings').addEventListener('click', openSettings);
    $('s-close').addEventListener('click', closeSettings);
    $('s-save').addEventListener('click', saveSettingsForm);

    // Lead
    $('btn-lead').addEventListener('click', openLeadModal);
    $('lead-close').addEventListener('click', closeLeadModal);
    $('lead-form').addEventListener('submit', submitLead);

    // Suggested prompts
    document.querySelectorAll('.suggest').forEach(el => {
        el.addEventListener('click', () => {
            $('chat-input').value = el.dataset.prompt;
            $('chat-input').focus();
        });
    });

    pushChatBubble('bot',
        'Привет! Я ваш AI-сметчик. Кликайте на 3D-модель слева, чтобы менять материалы, или просто напишите мне: «Хочу паркет, краску на стенах и тёплый пол в санузле».'
    );

    const s = loadSettings();
    if (!s.apiKey) {
        setTimeout(() => {
            pushChatBubble('bot',
                'Чтобы я мог отвечать — добавьте API-ключ Neuroapi в настройках (⚙️ справа от поля ввода).',
                { system: true }
            );
        }, 1500);
    }
}

document.addEventListener('DOMContentLoaded', init);
