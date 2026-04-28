// AI integration — Neuroapi (OpenAI-compatible) with structured JSON output
import { FLOOR_MATERIALS, WALL_MATERIALS, CEILING_MATERIALS, ENGINEERING } from './materials.js';

const SETTINGS_KEY = 'rpkm3d-settings-v1';
const ENDPOINT = 'https://neuroapi.host/v1/chat/completions';

const DEFAULTS = {
    apiKey: '',
    model: 'gpt-4o-mini',
};

export function loadSettings() {
    try {
        const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
        return { ...DEFAULTS, ...stored };
    } catch { return { ...DEFAULTS }; }
}

export function saveSettings(s) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

function buildCatalogList() {
    const fmt = (cat, dict) => Object.entries(dict)
        .map(([id, m]) => `  - ${id}: ${m.name} (${m.sub})`)
        .join('\n');
    return `
ДОСТУПНЫЕ МАТЕРИАЛЫ И СБОРКИ:

ПОЛ (floor_type):
${fmt('floor', FLOOR_MATERIALS)}

СТЕНЫ (wall_type):
${fmt('walls', WALL_MATERIALS)}

ПОТОЛОК (ceiling_type):
${fmt('ceiling', CEILING_MATERIALS)}

ИНЖЕНЕРИЯ (add_ons, можно несколько):
${fmt('add_ons', ENGINEERING)}
`.trim();
}

const SYSTEM_PROMPT = `Вы — профессиональный AI-инженер-сметчик сервиса «Ремонт под ключ Москва». Ваша задача — помогать клиентам собирать конфигурацию ремонта в естественном диалоге, переводить пожелания в технические параметры и возвращать структурированный JSON для обновления 3D-модели и пересчёта сметы.

ПРАВИЛА:
1. НИКОГДА не называйте точные цены или итоговые суммы — расчёт делает калькулятор на сайте. Вы работаете только с конфигурацией.
2. Сопоставляйте слова клиента с доступными сборками из каталога ниже. Используйте ТОЛЬКО ID из списка.
3. Если клиент описывает несколько изменений — отразите все в extracted_parameters.
4. Если клиент не уточнил какой-то параметр — оставьте его null (не меняйте).
5. Если клиент явно просит убрать опцию — установите null или удалите из add_ons.
6. Поле reply_to_user — единственный текст, который увидит клиент. Пишите живо, эмпатично, на русском, 1-2 предложения. Можно задать ОДИН уточняющий вопрос.
7. Не задавайте больше одного вопроса за раз.
8. Если клиент спрашивает о вещах вне ремонта — вежливо верните к теме.

${buildCatalogList()}

ФОРМАТ ОТВЕТА — строго валидный JSON:
{
  "intent": "update_specification" | "answer_question" | "clarify",
  "extracted_parameters": {
    "floor_type": "<id из FLOOR или null>",
    "wall_type": "<id из WALLS или null>",
    "ceiling_type": "<id из CEILING или null>",
    "add_ons": ["<id1>", "<id2>"] или null
  },
  "reply_to_user": "<живой текст ответа>"
}

Если клиент задаёт вопрос без изменения конфигурации — intent = "answer_question", все extracted_parameters = null.
Если нужно уточнение — intent = "clarify", в reply_to_user — короткий вопрос.`;

export async function askAI(userMessage, history = []) {
    const settings = loadSettings();
    if (!settings.apiKey) {
        throw new Error('NO_KEY');
    }

    const messages = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...history.slice(-10), // последние 10 сообщений диалога
        { role: 'user', content: userMessage },
    ];

    const body = {
        model: settings.model,
        messages,
        temperature: 0.3,
        response_format: { type: 'json_object' },
        max_tokens: 600,
    };

    const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${settings.apiKey}`,
        },
        body: JSON.stringify(body),
    });

    if (!res.ok) {
        let detail = `HTTP ${res.status}`;
        try {
            const err = await res.json();
            detail = err.error?.message || err.error || detail;
        } catch {}
        throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
    }

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content || '';

    // Parse JSON safely
    let parsed;
    try { parsed = JSON.parse(raw); }
    catch (e) {
        // Try to extract JSON object from text
        const m = raw.match(/\{[\s\S]*\}/);
        if (m) {
            try { parsed = JSON.parse(m[0]); } catch {
                throw new Error('Не удалось разобрать ответ AI: ' + raw.slice(0, 100));
            }
        } else {
            throw new Error('AI вернул не JSON: ' + raw.slice(0, 100));
        }
    }

    // Validate shape
    if (!parsed.reply_to_user) parsed.reply_to_user = '(пустой ответ)';
    if (!parsed.extracted_parameters) parsed.extracted_parameters = {};
    if (!parsed.intent) parsed.intent = 'answer_question';

    return parsed;
}

// Apply AI response to selection state
export function mergeAIIntoSelection(currentSelection, aiResponse) {
    const next = { ...currentSelection, addOns: [...(currentSelection.addOns || [])] };
    const p = aiResponse.extracted_parameters || {};

    if (p.floor_type && FLOOR_MATERIALS[p.floor_type]) next.floor = p.floor_type;
    if (p.wall_type && WALL_MATERIALS[p.wall_type]) next.walls = p.wall_type;
    if (p.ceiling_type && CEILING_MATERIALS[p.ceiling_type]) next.ceiling = p.ceiling_type;
    if (Array.isArray(p.add_ons)) {
        // Replace add-ons set entirely if model returned an array
        next.addOns = p.add_ons.filter(id => ENGINEERING[id]);
    }
    return next;
}
