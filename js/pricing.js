import {
    FLOOR_MATERIALS, WALL_MATERIALS, CEILING_MATERIALS,
    ENGINEERING, BASELINE_WORKS, STUDIO, findMaterial,
} from './materials.js';

// Calculate full estimate for current selection
export function calculate(selection) {
    const floor = FLOOR_MATERIALS[selection.floor] || FLOOR_MATERIALS.laminate;
    const walls = WALL_MATERIALS[selection.walls] || WALL_MATERIALS.paint;
    const ceiling = CEILING_MATERIALS[selection.ceiling] || CEILING_MATERIALS.stretch;
    const addOns = (selection.addOns || []).map(id => ENGINEERING[id]).filter(Boolean);

    // Areas
    const fA = STUDIO.floorArea;
    const wA = STUDIO.wallArea;
    const cA = STUDIO.ceilingArea;

    // Baseline rough works (every renovation needs this)
    const baselineCost = BASELINE_WORKS.pricePerM2Floor * fA;

    // Surface materials (work + material bundled in pricePerM2)
    const floorCost   = floor.pricePerM2   * fA;
    const wallsCost   = walls.pricePerM2   * wA;
    const ceilingCost = ceiling.pricePerM2 * cA;

    // Add-ons
    let addOnsCost = 0;
    const addOnsBreakdown = [];
    for (const a of addOns) {
        let cost = 0;
        if (a.pricing.type === 'fixed') cost = a.pricing.value;
        else if (a.pricing.type === 'floor_per_m2') cost = a.pricing.value * fA;
        else if (a.pricing.type === 'walls_ceiling_per_m2') cost = a.pricing.value * (wA + cA);
        else if (a.pricing.type === 'walls_per_m2') cost = a.pricing.value * wA;
        addOnsCost += cost;
        addOnsBreakdown.push({ name: a.name, cost });
    }

    const subtotal = baselineCost + floorCost + wallsCost + ceilingCost + addOnsCost;

    // Vilka ±10%
    const low = Math.round(subtotal * 0.92);
    const high = Math.round(subtotal * 1.10);

    // Per м² (по полу)
    const lowPerM2 = Math.round(low / fA);
    const highPerM2 = Math.round(high / fA);
    const avgPerM2 = Math.round((low + high) / 2 / fA);

    // Breakdown by category (works / rough materials / finish materials)
    // Approximate split: works ~35%, rough materials ~20%, finish materials ~45%
    const works = Math.round(subtotal * 0.35);
    const rough = Math.round(subtotal * 0.20);
    const finish = Math.round(subtotal * 0.45);

    // Avatar segmentation
    const avatar = avatarFor(avgPerM2);

    // Estimated days
    const days = estimateDays(fA, avgPerM2);

    return {
        selection: { floor: floor.name, walls: walls.name, ceiling: ceiling.name },
        addOns: addOnsBreakdown,
        subtotal,
        low,
        high,
        lowPerM2,
        highPerM2,
        avgPerM2,
        breakdown: { works, rough, finish },
        avatar,
        days,
        areas: { floor: fA, walls: wA, ceiling: cA },
    };
}

function avatarFor(avgPerM2) {
    if (avgPerM2 < 38000)  return { id: 'svetlana', name: 'Светлана',  segment: 'Стандарт',   color: '#6e9f6e' };
    if (avgPerM2 < 65000)  return { id: 'maxim',    name: 'Максим',    segment: 'Евроремонт', color: '#c97b48' };
    if (avgPerM2 < 100000) return { id: 'irina',    name: 'Ирина',     segment: 'Евро+',       color: '#8b5fbf' };
    return                       { id: 'alexander', name: 'Александр', segment: 'Премиум',    color: '#1e3a5f' };
}

function estimateDays(area, avgPerM2) {
    // Rough rule: 1 m² ≈ 1 day for euro, scaled by tier
    const tierFactor = avgPerM2 < 38000 ? 0.7
                     : avgPerM2 < 65000 ? 1.0
                     : avgPerM2 < 100000 ? 1.3
                     : 1.7;
    return Math.max(20, Math.round(area * tierFactor));
}

export function formatRub(n) {
    if (n >= 1_000_000) {
        const m = n / 1_000_000;
        return m.toFixed(m >= 10 ? 1 : 2).replace('.', ',') + ' млн ₽';
    }
    if (n >= 1_000) {
        return Math.round(n / 1000) + ' тыс ₽';
    }
    return n.toLocaleString('ru-RU') + ' ₽';
}

export function formatRubFull(n) {
    return Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ') + ' ₽';
}

export function formatDays(days) {
    const months = (days / 22).toFixed(1).replace('.', ',');
    return `${days} раб. дней (~${months} мес)`;
}
