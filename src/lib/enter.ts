/** Animação é enfeite: sem o motor carregado, o elemento nasce visível em vez de esperar por ele. */
export const fx = { ready: false }
export const enter = <T,>(from: T): T | false => (fx.ready ? from : false)
