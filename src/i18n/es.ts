// All user-facing Spanish copy lives in this module.
export const es = {
  app: {
    title: "Mi calendario",
    tagline:
      "Calendario familiar para imprimir. Feriados oficiales de Argentina y las fechas de cada perfil. Elegí colores y formato, y guardalo en PDF.",
    loading: "Estamos preparando tu calendario.",
    loadError: "No pudimos cargar los datos del calendario.",
  },
  common: {
    close: "Cerrar",
    cancel: "Cancelar",
  },
  header: {
    sampleBadge: "Datos de ejemplo",
    sampleTooltip: "Titulares y fechas inventados",
    ownerLabel: "Perfil",
    yearLabel: "Año",
    customize: "Personalizar",
    print: "Imprimir",
    printNewTab: "Imprimir en pestaña nueva",
  },
  calendar: {
    regionLabel: "Calendario",
    monthsNav: "Meses",
    emptyMonth: "Este mes no hay fechas de {owner}",
    monthDatesTitle: "Fechas del mes",
    rangeStart: "empieza",
    rangeMiddle: "continúa",
    rangeEnd: "termina",
    day: "día {day}",
  },
  dateTypes: {
    birthday: "Cumpleaños",
    anniversary: "Aniversario",
    special: "Fecha especial",
  },
  holidayTypes: {
    fixed: "Feriado inamovible",
    movable: "Feriado trasladable",
    bridge: "Día puente",
    other: "Otro día no laborable",
  },
  legend: {
    title: "Referencias",
    holidaysOff: "Los feriados están ocultos.",
    birthdaysOff: "Los cumpleaños y aniversarios están ocultos.",
    specialOff: "Las fechas especiales están ocultas.",
    noBirthdays: "Este perfil no tiene cumpleaños ni aniversarios.",
    sourceFresh:
      "Feriados oficiales · fuente: ArgentinaDatos · actualizados el {date}",
    sourceSnapshot:
      "Feriados oficiales · fuente: ArgentinaDatos · según los datos del {date}",
    sourceNone: "Feriados oficiales · fuente: ArgentinaDatos",
  },
  holidayNotice: {
    revalidating: "Buscando cambios en los feriados…",
    staleError: "No pudimos actualizar los feriados. Mostramos los del {date}.",
    missingYear: "Todavía no hay feriados oficiales para {year}.",
    missingError: "No pudimos cargar los feriados de {year}.",
    retry: "Reintentar",
  },
  storage: {
    unavailable:
      "No se pueden guardar los cambios en este navegador. El calendario funciona igual, pero las preferencias no se conservan.",
  },
  customize: {
    title: "Personalizar",
    description:
      "Los cambios se ven al instante y se guardan para este perfil.",
    weekStart: "Inicio de semana",
    weekStartOptions: { monday: "Lunes", sunday: "Domingo" },
    language: "Idioma del calendario",
    languageOptions: { es: "Español", en: "English" },
    format: "Formato",
    formatOptions: { a4: "A4 apaisado", agenda: "Agenda" },
    background: "Fondo",
    backgroundHint: "Se ve sutil en los días con cumpleaños y aniversarios.",
    backgroundOptions: {
      plain: "Sin fondo",
      confetti: "Confeti",
      balloons: "Globos",
      hearts: "Corazones",
    },
    palette: "Colores",
    paletteOptions: {
      ocean: "Océano",
      forest: "Bosque",
      plum: "Ciruela",
      terracotta: "Terracota",
      slate: "Pizarra",
      teal: "Turquesa",
      custom: "Personalizado",
    },
    customColors: {
      primary: "Color principal",
      secondary: "Color de relleno",
      accent: "Color de acento",
    },
    lowContrast:
      "Este color se distingue poco del fondo blanco. Probá uno más oscuro.",
    show: "Qué mostrar",
    showOptions: {
      holidays: "Feriados",
      birthdays: "Cumpleaños y aniversarios",
      special: "Fechas especiales",
    },
    resetButton: "Restablecer la demo",
    resetTitle: "¿Restablecer la demo?",
    resetDescription: "Vuelve a los titulares y colores de ejemplo",
    resetConfirm: "Restablecer",
    resetHint: "Vuelve a la familia de ejemplo.",
  },
  print: {
    footer: "Mi calendario · feriados oficiales: ArgentinaDatos",
    bannerText: "Tu calendario está listo para imprimir.",
    bannerButton: "Imprimir o guardar en PDF",
  },
  showcase: {
    open: "Abrir la demo",
    title: "Mi calendario",
  },
} as const;

/** Replaces `{name}` placeholders in a copy string. */
export function format(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
