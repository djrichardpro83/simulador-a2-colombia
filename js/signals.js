// Librería vectorial SVG de Señales de Tránsito de Colombia (Manual de Señalización Vial)
// 100 % offline, escalable sin pixelación y de alto contraste

window.SIGNALS_DB = {
  "SR-01": {
    code: "SR-01",
    name: "PARE",
    category: "Reglamentaria",
    desc: "Detención total obligatoria (velocidad 0 km/h) antes de la línea de pare.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SR-01 PARE">
      <polygon points="36,8 84,8 112,36 112,84 84,112 36,112 8,84 8,36" fill="#D32F2F" stroke="#FFFFFF" stroke-width="5"/>
      <polygon points="38,13 82,13 107,38 107,82 82,107 38,107 13,82 13,38" fill="none" stroke="#FFFFFF" stroke-width="2.5"/>
      <text x="60" y="70" text-anchor="middle" fill="#FFFFFF" font-family="Arial Black, Impact, sans-serif" font-size="29" font-weight="900" letter-spacing="1">PARE</text>
    </svg>`
  },
  "SR-02": {
    code: "SR-02",
    name: "Ceda el paso",
    category: "Reglamentaria",
    desc: "Reduzca la velocidad y ceda el paso a los vehículos de la vía prioritaria.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SR-02 Ceda el paso">
      <polygon points="10,16 110,16 60,106" fill="#FFFFFF" stroke="#D32F2F" stroke-width="12" stroke-linejoin="round"/>
      <text x="60" y="42" text-anchor="middle" fill="#111111" font-family="Arial, sans-serif" font-size="11" font-weight="800">CEDA</text>
      <text x="60" y="55" text-anchor="middle" fill="#111111" font-family="Arial, sans-serif" font-size="11" font-weight="800">EL PASO</text>
    </svg>`
  },
  "SR-04": {
    code: "SR-04",
    name: "Prohibido girar a la izquierda",
    category: "Reglamentaria",
    desc: "Prohíbe el giro hacia la izquierda en la intersección.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SR-04 Prohibido girar a la izquierda">
      <circle cx="60" cy="60" r="52" fill="#FFFFFF" stroke="#D32F2F" stroke-width="11"/>
      <path d="M72,88 L72,56 Q72,46 62,46 L42,46" fill="none" stroke="#111111" stroke-width="9" stroke-linecap="round"/>
      <polygon points="44,33 26,46 44,59" fill="#111111"/>
      <line x1="25" y1="25" x2="95" y2="95" stroke="#D32F2F" stroke-width="10"/>
    </svg>`
  },
  "SR-06": {
    code: "SR-06",
    name: "Prohibido girar en U",
    category: "Reglamentaria",
    desc: "Prohíbe realizar maniobra de retorno (giro de 180 grados).",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SR-06 Prohibido girar en U">
      <circle cx="60" cy="60" r="52" fill="#FFFFFF" stroke="#D32F2F" stroke-width="11"/>
      <path d="M76,86 L76,48 A16,16 0 0,0 44,48 L44,68" fill="none" stroke="#111111" stroke-width="9" stroke-linecap="round"/>
      <polygon points="32,64 44,82 56,64" fill="#111111"/>
      <line x1="25" y1="25" x2="95" y2="95" stroke="#D32F2F" stroke-width="10"/>
    </svg>`
  },
  "SR-14": {
    code: "SR-14",
    name: "Prohibido adelantar",
    category: "Reglamentaria",
    desc: "Prohíbe realizar maniobras de adelantamiento en el tramo señalado.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SR-14 Prohibido adelantar">
      <circle cx="60" cy="60" r="52" fill="#FFFFFF" stroke="#D32F2F" stroke-width="11"/>
      <!-- Auto izquierdo (adelantando) -->
      <rect x="27" y="49" width="24" height="22" rx="4" fill="#D32F2F"/>
      <rect x="30" y="42" width="18" height="10" rx="3" fill="#D32F2F"/>
      <rect x="29" y="71" width="6" height="7" rx="1" fill="#D32F2F"/>
      <rect x="43" y="71" width="6" height="7" rx="1" fill="#D32F2F"/>
      <!-- Auto derecho -->
      <rect x="68" y="49" width="24" height="22" rx="4" fill="#111111"/>
      <rect x="71" y="42" width="18" height="10" rx="3" fill="#111111"/>
      <rect x="70" y="71" width="6" height="7" rx="1" fill="#111111"/>
      <rect x="84" y="71" width="6" height="7" rx="1" fill="#111111"/>
      <line x1="25" y1="25" x2="95" y2="95" stroke="#D32F2F" stroke-width="10"/>
    </svg>`
  },
  "SR-22": {
    code: "SR-22",
    name: "Prohibido motocicletas",
    category: "Reglamentaria",
    desc: "Prohíbe la circulación de motocicletas, motociclos y mototriciclos.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SR-22 Prohibido motocicletas">
      <circle cx="60" cy="60" r="52" fill="#FFFFFF" stroke="#D32F2F" stroke-width="11"/>
      <!-- Motociclista estilizado -->
      <circle cx="37" cy="76" r="11" fill="none" stroke="#111111" stroke-width="5"/>
      <circle cx="83" cy="76" r="11" fill="none" stroke="#111111" stroke-width="5"/>
      <path d="M37,76 L54,58 L71,58 L83,76 M50,58 L44,47 M66,46 L76,54" stroke="#111111" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="58" cy="39" r="7" fill="#111111"/>
      <line x1="25" y1="25" x2="95" y2="95" stroke="#D32F2F" stroke-width="10"/>
    </svg>`
  },
  "SR-26": {
    code: "SR-26",
    name: "Prohibido parquear",
    category: "Reglamentaria",
    desc: "Prohíbe estacionar vehículos en el costado señalizado.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SR-26 Prohibido parquear">
      <circle cx="60" cy="60" r="52" fill="#FFFFFF" stroke="#D32F2F" stroke-width="11"/>
      <text x="60" y="79" text-anchor="middle" fill="#111111" font-family="Arial Black, sans-serif" font-size="56" font-weight="900">P</text>
      <line x1="25" y1="25" x2="95" y2="95" stroke="#D32F2F" stroke-width="10"/>
    </svg>`
  },
  "SR-28": {
    code: "SR-28",
    name: "Prohibido parquear ni detenerse",
    category: "Reglamentaria",
    desc: "Prohíbe estacionar y también detenerse momentáneamente (ni para bajar pasajeros).",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SR-28 Prohibido parquear ni detenerse">
      <circle cx="60" cy="60" r="52" fill="#FFFFFF" stroke="#D32F2F" stroke-width="11"/>
      <text x="60" y="79" text-anchor="middle" fill="#111111" font-family="Arial Black, sans-serif" font-size="54" font-weight="900">P</text>
      <line x1="25" y1="25" x2="95" y2="95" stroke="#D32F2F" stroke-width="9"/>
      <line x1="95" y1="25" x2="25" y2="95" stroke="#D32F2F" stroke-width="9"/>
    </svg>`
  },
  "SR-30": {
    code: "SR-30",
    name: "Velocidad máxima 50 km/h",
    category: "Reglamentaria",
    desc: "Límite máximo urbano general según Ley 2251 de 2022.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SR-30 Velocidad máxima 50">
      <circle cx="60" cy="60" r="52" fill="#FFFFFF" stroke="#D32F2F" stroke-width="11"/>
      <text x="60" y="72" text-anchor="middle" fill="#111111" font-family="Arial Black, sans-serif" font-size="44" font-weight="900">50</text>
      <text x="60" y="92" text-anchor="middle" fill="#111111" font-family="Arial, sans-serif" font-size="13" font-weight="700">km/h</text>
    </svg>`
  },
  "SR-30B": {
    code: "SR-30 (30)",
    name: "Velocidad máxima 30 km/h",
    category: "Reglamentaria",
    desc: "Límite máximo en zonas escolares y residenciales (Ley 2251 de 2022).",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SR-30 Velocidad máxima 30">
      <circle cx="60" cy="60" r="52" fill="#FFFFFF" stroke="#D32F2F" stroke-width="11"/>
      <text x="60" y="72" text-anchor="middle" fill="#111111" font-family="Arial Black, sans-serif" font-size="44" font-weight="900">30</text>
      <text x="60" y="92" text-anchor="middle" fill="#111111" font-family="Arial, sans-serif" font-size="13" font-weight="700">km/h</text>
    </svg>`
  },
  "SP-01": {
    code: "SP-01",
    name: "Curva peligrosa a la derecha",
    category: "Preventiva",
    desc: "Advierte proximidad de curva pronunciada a la derecha; reduzca velocidad antes.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SP-01 Curva peligrosa a la derecha">
      <polygon points="60,6 114,60 60,114 6,60" fill="#FFC107" stroke="#111111" stroke-width="5" stroke-linejoin="round"/>
      <path d="M46,88 L46,56 Q46,44 58,44 L74,44" fill="none" stroke="#111111" stroke-width="9" stroke-linecap="round"/>
      <polygon points="71,32 89,44 71,56" fill="#111111"/>
    </svg>`
  },
  "SP-11": {
    code: "SP-11",
    name: "Intersección de vías",
    category: "Preventiva",
    desc: "Advierte proximidad de un cruce con otra vía al mismo nivel.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SP-11 Intersección de vías">
      <polygon points="60,6 114,60 60,114 6,60" fill="#FFC107" stroke="#111111" stroke-width="5" stroke-linejoin="round"/>
      <rect x="54" y="30" width="12" height="60" rx="2" fill="#111111"/>
      <rect x="30" y="54" width="60" height="12" rx="2" fill="#111111"/>
    </svg>`
  },
  "SP-20": {
    code: "SP-20",
    name: "Glorieta",
    category: "Preventiva",
    desc: "Advierte proximidad de glorieta; tienen prelación quienes circulan dentro.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SP-20 Glorieta">
      <polygon points="60,6 114,60 60,114 6,60" fill="#FFC107" stroke="#111111" stroke-width="5" stroke-linejoin="round"/>
      <path d="M60,36 A24,24 0 0,1 81,48" fill="none" stroke="#111111" stroke-width="7" stroke-linecap="round"/>
      <polygon points="85,41 85,56 72,51" fill="#111111"/>
      <path d="M81,72 A24,24 0 0,1 46,80" fill="none" stroke="#111111" stroke-width="7" stroke-linecap="round"/>
      <polygon points="49,87 38,76 52,72" fill="#111111"/>
      <path d="M38,54 A24,24 0 0,1 52,37" fill="none" stroke="#111111" stroke-width="7" stroke-linecap="round"/>
      <polygon points="46,31 60,35 51,45" fill="#111111"/>
    </svg>`
  },
  "SP-25": {
    code: "SP-25",
    name: "Resalto",
    category: "Preventiva",
    desc: "Advierte reductor de velocidad físico; frene antes y crúcelo en línea recta.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SP-25 Resalto">
      <polygon points="60,6 114,60 60,114 6,60" fill="#FFC107" stroke="#111111" stroke-width="5" stroke-linejoin="round"/>
      <path d="M26,72 L44,72 Q60,42 76,72 L94,72 L94,78 L26,78 Z" fill="#111111"/>
    </svg>`
  },
  "SP-44": {
    code: "SP-44",
    name: "Superficie deslizante",
    category: "Preventiva",
    desc: "Pavimento resbaladizo; reduzca velocidad y evite frenazos o inclinaciones bruscas.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SP-44 Superficie deslizante">
      <polygon points="60,6 114,60 60,114 6,60" fill="#FFC107" stroke="#111111" stroke-width="5" stroke-linejoin="round"/>
      <rect x="44" y="34" width="32" height="16" rx="4" fill="#111111"/>
      <rect x="49" y="27" width="22" height="10" rx="3" fill="#111111"/>
      <path d="M46,54 Q38,64 48,74 Q56,82 44,90" fill="none" stroke="#111111" stroke-width="5" stroke-linecap="round"/>
      <path d="M72,54 Q64,64 74,74 Q82,82 70,90" fill="none" stroke="#111111" stroke-width="5" stroke-linecap="round"/>
    </svg>`
  },
  "SP-46": {
    code: "SP-46",
    name: "Peatones en la vía",
    category: "Preventiva",
    desc: "Advierte cruce frecuente de peatones; reduzca velocidad y ceda prioridad.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SP-46 Peatones en la vía">
      <polygon points="60,6 114,60 60,114 6,60" fill="#FFC107" stroke="#111111" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="60" cy="34" r="7" fill="#111111"/>
      <path d="M60,42 L57,63 L47,85 M58,63 L71,85 M47,54 L60,48 L72,58" stroke="#111111" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </svg>`
  },
  "SP-47": {
    code: "SP-47",
    name: "Zona escolar",
    category: "Preventiva",
    desc: "Proximidad de colegio o escuela; velocidad máxima obligatoria 30 km/h.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SP-47 Zona escolar">
      <polygon points="60,6 114,60 60,114 6,60" fill="#FFC107" stroke="#111111" stroke-width="5" stroke-linejoin="round"/>
      <!-- Niño 1 -->
      <circle cx="48" cy="38" r="6" fill="#111111"/>
      <path d="M48,45 L46,64 L39,82 M46,64 L54,82 M38,55 L48,50 L58,56" stroke="#111111" stroke-width="5" stroke-linecap="round" fill="none"/>
      <!-- Niño 2 -->
      <circle cx="72" cy="43" r="5.5" fill="#111111"/>
      <path d="M72,50 L71,66 L64,82 M71,66 L79,82 M62,56 L72,54 L80,61" stroke="#111111" stroke-width="4.8" stroke-linecap="round" fill="none"/>
    </svg>`
  },
  "SP-59": {
    code: "SP-59",
    name: "Ciclistas en la vía",
    category: "Preventiva",
    desc: "Presencia o cruce de ciclistas; adelantar dejando mínimo 1.5 m laterales.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SP-59 Ciclistas en la vía">
      <polygon points="60,6 114,60 60,114 6,60" fill="#FFC107" stroke="#111111" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="42" cy="74" r="10" fill="none" stroke="#111111" stroke-width="4.5"/>
      <circle cx="78" cy="74" r="10" fill="none" stroke="#111111" stroke-width="4.5"/>
      <path d="M42,74 L56,57 L71,57 L78,74 M56,57 L62,74 L78,74 M67,48 L75,48" stroke="#111111" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="60" cy="40" r="5.5" fill="#111111"/>
    </svg>`
  },
  "SPO-01": {
    code: "SPO-01",
    name: "Trabajos en la vía (Transitoria)",
    category: "Transitoria (Obra)",
    desc: "Fondo naranja: trabajos temporales en la vía, reduzca velocidad y extreme alerta.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SPO-01 Trabajos en la vía">
      <polygon points="60,6 114,60 60,114 6,60" fill="#FF6D00" stroke="#111111" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="62" cy="36" r="6" fill="#111111"/>
      <path d="M62,43 L56,60 L48,80 M56,60 L66,80 M47,53 L60,48 L70,58" stroke="#111111" stroke-width="5" stroke-linecap="round" fill="none"/>
      <line x1="47" y1="53" x2="78" y2="79" stroke="#111111" stroke-width="4" stroke-linecap="round"/>
      <polygon points="73,82 88,82 82,70" fill="#111111"/>
    </svg>`
  },
  "SP-15": {
    code: "SP-15",
    name: "Bifurcación a la derecha",
    category: "Preventiva",
    desc: "Advierte la proximidad de una bifurcación o empalme de vía hacia el costado derecho.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SP-15 Bifurcación a la derecha">
      <polygon points="60,6 114,60 60,114 6,60" fill="#FFD600" stroke="#111111" stroke-width="5" stroke-linejoin="round"/>
      <line x1="54" y1="88" x2="54" y2="34" stroke="#111111" stroke-width="11" stroke-linecap="butt"/>
      <line x1="54" y1="62" x2="78" y2="38" stroke="#111111" stroke-width="10" stroke-linecap="butt"/>
    </svg>`
  },
  "SP-29": {
    code: "SP-29",
    name: "Proximidad a señal PARE",
    category: "Preventiva",
    desc: "Advierte con anticipación que más adelante encontrará una señal reglamentaria de PARE.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SP-29 Proximidad a señal PARE">
      <polygon points="60,6 114,60 60,114 6,60" fill="#FFD600" stroke="#111111" stroke-width="5" stroke-linejoin="round"/>
      <polygon points="60,20 71,33 65,33 65,43 55,43 55,33 49,33" fill="#111111"/>
      <polygon points="48,48 72,48 84,60 84,82 72,94 48,94 36,82 36,60" fill="#D32F2F" stroke="#FFFFFF" stroke-width="2.5"/>
      <text x="60" y="76" text-anchor="middle" fill="#FFFFFF" font-family="Arial,sans-serif" font-weight="900" font-size="15">PARE</text>
    </svg>`
  },
  "SR-41": {
    code: "SR-41",
    name: "Retén / Puesto de control",
    category: "Reglamentaria",
    desc: "Indica la existencia de un retén o puesto de control de autoridad donde debe detenerse.",
    svg: `<svg viewBox="0 0 120 120" role="img" aria-label="Señal SR-41 Retén">
      <circle cx="60" cy="60" r="52" fill="#FFFFFF" stroke="#D32F2F" stroke-width="11"/>
      <rect x="28" y="53" width="64" height="14" rx="7" fill="#111111"/>
    </svg>`
  }
};
