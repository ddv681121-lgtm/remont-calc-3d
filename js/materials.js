// Каталог материалов (Assemblies) — технологические сборки
// Цены откалиброваны под московский рынок Q1 2026

export const FLOOR_MATERIALS = {
    laminate: {
        name: 'Ламинат',
        sub: '32 класс, дуб натур.',
        pricePerM2: 4500,
        color: 0xb6905a,
        roughness: 0.65,
        metalness: 0.05,
        pattern: 'wood',
        tier: 'standard',
        emoji: '🟫',
    },
    vinyl: {
        name: 'Кварцвинил',
        sub: 'SPC 5 мм, замок UNI',
        pricePerM2: 6500,
        color: 0xa68263,
        roughness: 0.55,
        metalness: 0.05,
        pattern: 'wood',
        tier: 'standard',
        emoji: '🟫',
    },
    engineered: {
        name: 'Инженерная доска',
        sub: 'Дуб селект, тонир.',
        pricePerM2: 9500,
        color: 0xa17244,
        roughness: 0.4,
        metalness: 0.1,
        pattern: 'wood',
        tier: 'euro',
        emoji: '🪵',
    },
    porcelain: {
        name: 'Керамогранит',
        sub: 'Под камень, ректификат',
        pricePerM2: 7800,
        color: 0xc8c1b4,
        roughness: 0.25,
        metalness: 0.15,
        pattern: 'tile',
        tier: 'euro',
        emoji: '◽',
    },
    parquet: {
        name: 'Паркет массив',
        sub: 'Дуб, фасет.',
        pricePerM2: 14500,
        color: 0x8a5a30,
        roughness: 0.35,
        metalness: 0.1,
        pattern: 'wood',
        tier: 'premium',
        emoji: '🪵',
    },
    marble: {
        name: 'Мрамор',
        sub: 'Calacatta Italia',
        pricePerM2: 22000,
        color: 0xeee8df,
        roughness: 0.15,
        metalness: 0.2,
        pattern: 'marble',
        tier: 'premium',
        emoji: '⬜',
    },
};

export const WALL_MATERIALS = {
    paint: {
        name: 'Краска',
        sub: 'Подготовка + матовая',
        pricePerM2: 2200,
        color: 0xeae6dd,
        roughness: 0.85,
        metalness: 0.0,
        pattern: 'plaster',
        tier: 'standard',
        emoji: '🎨',
    },
    wallpaper: {
        name: 'Обои',
        sub: 'Флизелин под покраску',
        pricePerM2: 1900,
        color: 0xe8dccb,
        roughness: 0.9,
        metalness: 0.0,
        pattern: 'wallpaper',
        tier: 'standard',
        emoji: '📜',
    },
    decor_plaster: {
        name: 'Декор. штукатурка',
        sub: 'Венецианка / травертин',
        pricePerM2: 4800,
        color: 0xd9c9b0,
        roughness: 0.7,
        metalness: 0.05,
        pattern: 'stone',
        tier: 'euro',
        emoji: '🏛️',
    },
    panels: {
        name: 'Панели МДФ',
        sub: 'Буазери, шпон дуб',
        pricePerM2: 7200,
        color: 0xb18a5c,
        roughness: 0.45,
        metalness: 0.15,
        pattern: 'wood',
        tier: 'premium',
        emoji: '🟫',
    },
    stone: {
        name: 'Натуральный камень',
        sub: 'Травертин, мрамор',
        pricePerM2: 12000,
        color: 0xd5cdc0,
        roughness: 0.25,
        metalness: 0.2,
        pattern: 'marble',
        tier: 'premium',
        emoji: '🪨',
    },
};

export const CEILING_MATERIALS = {
    stretch: {
        name: 'Натяжной',
        sub: 'Матовый, теневой профиль',
        pricePerM2: 1500,
        color: 0xfafafa,
        roughness: 0.6,
        metalness: 0.0,
        pattern: 'plaster',
        tier: 'standard',
        emoji: '⬜',
    },
    drywall: {
        name: 'Гипсокартон',
        sub: 'Одноуровневый под покраску',
        pricePerM2: 3500,
        color: 0xf4f1ec,
        roughness: 0.85,
        metalness: 0.0,
        pattern: 'plaster',
        tier: 'euro',
        emoji: '⬜',
    },
    drywall_multi: {
        name: 'ГК многоуровневый',
        sub: 'С нишами и подсветкой',
        pricePerM2: 5500,
        color: 0xf4f1ec,
        roughness: 0.85,
        metalness: 0.0,
        pattern: 'plaster',
        tier: 'euro',
        emoji: '✨',
    },
    molding: {
        name: 'Лепнина',
        sub: 'Молдинги, карнизы',
        pricePerM2: 7500,
        color: 0xfaf5ec,
        roughness: 0.55,
        metalness: 0.05,
        pattern: 'plaster',
        tier: 'premium',
        emoji: '👑',
    },
};

// Add-ons: фиксированная стоимость или per-m² привязка
export const ENGINEERING = {
    soundproofing: {
        name: 'Шумоизоляция',
        sub: 'Стены + потолок (ЗИПС)',
        pricing: { type: 'walls_ceiling_per_m2', value: 1800 },
        tier: 'euro',
        emoji: '🔇',
    },
    warm_floor_bath: {
        name: 'Тёплый пол санузла',
        sub: 'Электрический + термостат',
        pricing: { type: 'fixed', value: 65000 },
        tier: 'standard',
        emoji: '♨️',
    },
    warm_floor_all: {
        name: 'Тёплый пол по квартире',
        sub: 'Водяной/электрический',
        pricing: { type: 'floor_per_m2', value: 4500 },
        tier: 'euro',
        emoji: '♨️',
    },
    smart_home: {
        name: 'Умный дом',
        sub: 'KNX/Lutron · свет, климат, шторы',
        pricing: { type: 'fixed', value: 220000 },
        tier: 'premium',
        emoji: '📱',
    },
    air_conditioning: {
        name: 'Кондиционирование',
        sub: 'Канальный кондиционер',
        pricing: { type: 'fixed', value: 180000 },
        tier: 'euro',
        emoji: '❄️',
    },
};

export const BASELINE_WORKS = {
    pricePerM2Floor: 12000,
    label: 'Черновые работы (стяжка, разводка, штукатурка)',
};

export const DEFAULT_SELECTION = {
    floor: 'laminate',
    walls: 'paint',
    ceiling: 'stretch',
    addOns: [],
};

// Studio dimensions are now mutable — see setStudioArea()
export const STUDIO = {
    width: 6.0,
    depth: 5.0,
    height: 2.8,
    get floorArea() { return +(this.width * this.depth).toFixed(1); },
    get ceilingArea() { return this.floorArea; },
    get wallArea() { return +(2 * (this.width + this.depth) * this.height).toFixed(1); },
    get bathArea() { return 4.0; },
};

// Set studio dimensions from total floor area (preserve aspect ratio ~1.2:1)
export function setStudioArea(area) {
    const ratio = 1.2; // width-to-depth
    const depth = Math.sqrt(area / ratio);
    const width = depth * ratio;
    STUDIO.width  = +width.toFixed(2);
    STUDIO.depth  = +depth.toFixed(2);
}

export function findMaterial(id) {
    return FLOOR_MATERIALS[id] || WALL_MATERIALS[id] || CEILING_MATERIALS[id] || ENGINEERING[id] || null;
}

// Synonym mapping for AI parser (lowercase substring matching)
export const SYNONYMS = {
    floor: {
        'ламинат': 'laminate', 'ламинированный': 'laminate',
        'кварцвинил': 'vinyl', 'spc': 'vinyl', 'lvt': 'vinyl',
        'инженерная доска': 'engineered', 'инженерка': 'engineered',
        'паркет': 'parquet', 'массив': 'parquet',
        'керамогранит': 'porcelain', 'плитка на пол': 'porcelain',
        'мрамор': 'marble', 'мраморный': 'marble',
    },
    walls: {
        'краска': 'paint', 'покраска': 'paint', 'под покраску': 'paint',
        'обои': 'wallpaper', 'флизелин': 'wallpaper',
        'штукатурка': 'decor_plaster', 'венецианка': 'decor_plaster',
        'панели': 'panels', 'буазери': 'panels', 'шпон': 'panels',
        'камень': 'stone', 'мрамор на стены': 'stone',
    },
    ceiling: {
        'натяжной': 'stretch', 'натяжные': 'stretch',
        'гипсокартон': 'drywall', 'гкл': 'drywall',
        'многоуровневый': 'drywall_multi', 'с подсветкой': 'drywall_multi',
        'лепнина': 'molding', 'молдинг': 'molding',
    },
    addOns: {
        'шумоизоляция': 'soundproofing', 'звукоизоляция': 'soundproofing',
        'тёплый пол ванная': 'warm_floor_bath', 'теплый пол ванная': 'warm_floor_bath',
        'теплый пол санузел': 'warm_floor_bath',
        'тёплый пол по квартире': 'warm_floor_all',
        'умный дом': 'smart_home', 'smart home': 'smart_home',
        'кондиционер': 'air_conditioning', 'кондиционирование': 'air_conditioning',
    },
};
