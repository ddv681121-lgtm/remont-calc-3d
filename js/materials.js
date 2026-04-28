// Каталог материалов (Assemblies) — технологические сборки
// Каждая позиция = «пирог» (работа + материалы) с ценой за 1 м²
// Цвет/параметры — для отображения в 3D через MeshStandardMaterial

export const FLOOR_MATERIALS = {
    laminate: {
        name: 'Ламинат',
        sub: '32 класс, замок Click',
        pricePerM2: 4500,
        color: 0xb6905a,
        roughness: 0.55,
        metalness: 0.05,
        tier: 'standard',
        emoji: '🟫',
    },
    vinyl: {
        name: 'Кварцвинил',
        sub: 'SPC, 5 мм, замок UNI',
        pricePerM2: 6500,
        color: 0xa68263,
        roughness: 0.6,
        metalness: 0.05,
        tier: 'standard',
        emoji: '🟫',
    },
    engineered: {
        name: 'Инженерная доска',
        sub: 'Дуб, тонировка натур.',
        pricePerM2: 9500,
        color: 0xa17244,
        roughness: 0.5,
        metalness: 0.1,
        tier: 'euro',
        emoji: '🪵',
    },
    porcelain: {
        name: 'Керамогранит',
        sub: 'Под камень, ректификат',
        pricePerM2: 7800,
        color: 0xc8c1b4,
        roughness: 0.3,
        metalness: 0.1,
        tier: 'euro',
        emoji: '◽',
    },
    parquet: {
        name: 'Паркет массив',
        sub: 'Дуб селект, фасет.',
        pricePerM2: 14500,
        color: 0x8a5a30,
        roughness: 0.4,
        metalness: 0.1,
        tier: 'premium',
        emoji: '🪵',
    },
    marble: {
        name: 'Мрамор',
        sub: 'Италия, Calacatta',
        pricePerM2: 22000,
        color: 0xeee8df,
        roughness: 0.2,
        metalness: 0.15,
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
        tier: 'euro',
        emoji: '🏛️',
    },
    panels: {
        name: 'Панели МДФ',
        sub: 'Буазери, шпон дуб',
        pricePerM2: 7200,
        color: 0xb18a5c,
        roughness: 0.45,
        metalness: 0.1,
        tier: 'premium',
        emoji: '🟫',
    },
    stone: {
        name: 'Натуральный камень',
        sub: 'Травертин, мрамор',
        pricePerM2: 12000,
        color: 0xd5cdc0,
        roughness: 0.25,
        metalness: 0.15,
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
        roughness: 0.7,
        metalness: 0.0,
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
        tier: 'euro',
        emoji: '✨',
    },
    molding: {
        name: 'Лепнина',
        sub: 'Молдинги, карнизы',
        pricePerM2: 7500,
        color: 0xfaf5ec,
        roughness: 0.6,
        metalness: 0.05,
        tier: 'premium',
        emoji: '👑',
    },
};

// Add-ons: фиксированная стоимость или per-m² привязка к нужной поверхности
export const ENGINEERING = {
    soundproofing: {
        name: 'Шумоизоляция',
        sub: 'Стены + потолок (ЗИПС/Акубэрриер)',
        pricing: { type: 'walls_ceiling_per_m2', value: 1800 },
        tier: 'euro',
        emoji: '🔇',
    },
    warm_floor_bath: {
        name: 'Тёплый пол санузла',
        sub: 'Электрический, термостат',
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
        sub: 'Свет, климат, шторы (KNX/Lutron)',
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

// Базовые работы (черновые), которые есть всегда
export const BASELINE_WORKS = {
    pricePerM2Floor: 12000,
    label: 'Черновые работы (стяжка, разводка, штукатурка)',
};

// Defaults
export const DEFAULT_SELECTION = {
    floor: 'laminate',
    walls: 'paint',
    ceiling: 'stretch',
    addOns: [],
};

// Geometry of demo studio (м)
export const STUDIO = {
    width: 6.0,
    depth: 5.0,
    height: 2.8,
    get floorArea() { return this.width * this.depth; },          // м² пола
    get ceilingArea() { return this.width * this.depth; },        // м² потолка
    get wallArea() { return 2 * (this.width + this.depth) * this.height; }, // м² стен (без вычета окон/дверей для простоты)
    get bathArea() { return 4.0; }, // условная площадь санузла
};

// Helper: lookup material by id across all categories
export function findMaterial(id) {
    return FLOOR_MATERIALS[id] || WALL_MATERIALS[id] || CEILING_MATERIALS[id] || ENGINEERING[id] || null;
}

// Map natural-language hints (used by AI fuzzy matching)
export const SYNONYMS = {
    floor: {
        'ламинат': 'laminate',
        'ламинированный': 'laminate',
        'кварцвинил': 'vinyl',
        'spc': 'vinyl',
        'lvt': 'vinyl',
        'инженерная доска': 'engineered',
        'инженерка': 'engineered',
        'паркет': 'parquet',
        'массив': 'parquet',
        'керамогранит': 'porcelain',
        'плитка на пол': 'porcelain',
        'мрамор': 'marble',
        'мраморный': 'marble',
    },
    walls: {
        'краска': 'paint',
        'покраска': 'paint',
        'под покраску': 'paint',
        'обои': 'wallpaper',
        'флизелин': 'wallpaper',
        'штукатурка': 'decor_plaster',
        'венецианка': 'decor_plaster',
        'травертин': 'stone',
        'панели': 'panels',
        'буазери': 'panels',
        'шпон': 'panels',
        'камень': 'stone',
        'мрамор на стены': 'stone',
    },
    ceiling: {
        'натяжной': 'stretch',
        'натяжные': 'stretch',
        'гипсокартон': 'drywall',
        'гкл': 'drywall',
        'многоуровневый': 'drywall_multi',
        'с подсветкой': 'drywall_multi',
        'лепнина': 'molding',
        'молдинг': 'molding',
        'карниз': 'molding',
    },
    addOns: {
        'шумоизоляция': 'soundproofing',
        'звукоизоляция': 'soundproofing',
        'тёплый пол ванная': 'warm_floor_bath',
        'теплый пол ванная': 'warm_floor_bath',
        'теплый пол санузел': 'warm_floor_bath',
        'тёплый пол по квартире': 'warm_floor_all',
        'теплый пол по всей': 'warm_floor_all',
        'умный дом': 'smart_home',
        'smart home': 'smart_home',
        'кондиционер': 'air_conditioning',
        'кондиционирование': 'air_conditioning',
    },
};
