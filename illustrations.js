'use strict';
const Illustrations = (() => {
  const wrap = inner =>
    `<svg viewBox="0 0 120 88" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

  const CHAIR = '<path d="M28 48 H56 V76 M28 24 V76 M56 48 V76" stroke-opacity="0.45"/>';
  const BODY_SIT = '<circle cx="42" cy="24" r="7"/><path d="M42 32 V52 H60 L64 74"/>';

  const svgs = {
    hand: wrap(
      '<path d="M34 52 V32 M44 50 V24 M54 50 V22 M64 52 V26 M74 56 L84 42" stroke="#2F7A58"/>' +
      '<path d="M34 52 Q52 68 72 56" fill="#DDEFE3" stroke="#2F7A58"/>' +
      '<path d="M22 24 L14 18 M92 26 L100 20" stroke="#F1BE4B"/>'
    ),
    shoulder: wrap(
      CHAIR + BODY_SIT +
      '<path d="M42 36 L58 38" stroke="#2F7A58"/>' +
      '<path d="M56 26 A11 11 0 1 1 48 44" stroke="#F1BE4B"/>' +
      '<path d="M45 41 L48 45 L53 43" stroke="#F1BE4B"/>'
    ),
    neck: wrap(
      '<circle cx="60" cy="30" r="11" stroke="#2F7A58"/>' +
      '<path d="M44 64 Q60 48 76 64" stroke="#2F7A58"/>' +
      '<path d="M34 28 Q26 30 32 36 M86 28 Q94 30 88 36" stroke="#F1BE4B"/>'
    ),
    chest: wrap(
      CHAIR + BODY_SIT +
      '<path d="M42 36 L26 28 M42 36 L68 28" stroke="#2F7A58"/>' +
      '<path d="M18 24 L26 28 M76 24 L68 28" stroke="#F1BE4B"/>'
    ),
    kneeLift: wrap(
      CHAIR +
      '<circle cx="42" cy="22" r="7"/><path d="M42 30 V50 H58 L58 74"/>' +
      '<path d="M44 50 L66 42 L68 62" stroke="#2F7A58"/>' +
      '<path d="M74 44 V32 M70 36 L74 32 L78 36" stroke="#F1BE4B"/>'
    ),
    ankle: wrap(
      CHAIR + BODY_SIT +
      '<path d="M64 74 L78 72" stroke="#2F7A58"/>' +
      '<circle cx="86" cy="64" r="9" stroke="#F1BE4B" stroke-dasharray="4 3"/>' +
      '<path d="M92 58 L95 63 L90 65" stroke="#F1BE4B"/>'
    ),
    legPoint: wrap(
      CHAIR +
      '<circle cx="40" cy="22" r="7"/><path d="M40 30 V50 L82 48" stroke="#2F7A58"/>' +
      '<path d="M82 48 L84 36" stroke="#F1BE4B"/>' +
      '<path d="M90 42 L84 34 L78 40" stroke="#F1BE4B"/>'
    ),
    tiptoe: wrap(
      '<path d="M24 44 H42 V76 M24 24 V76" stroke-opacity="0.45"/>' +
      '<circle cx="66" cy="20" r="7"/><path d="M66 28 V52 L62 72 L72 72 M66 36 L42 42" stroke="#2F7A58"/>' +
      '<path d="M84 68 V54 M80 58 L84 54 L88 58" stroke="#F1BE4B"/>'
    ),
    miniSquat: wrap(
      '<path d="M24 44 H42 V76 M24 24 V76" stroke-opacity="0.45"/>' +
      '<circle cx="64" cy="24" r="7"/><path d="M64 32 L72 52 L62 64 L66 76 M64 38 L42 44" stroke="#2F7A58"/>' +
      '<path d="M86 38 V52 M82 48 L86 52 L90 48" stroke="#F1BE4B"/>'
    ),
    walk: wrap(
      '<circle cx="58" cy="20" r="7"/><path d="M58 28 V48 M58 34 L44 44 M58 34 L72 42" stroke="#2F7A58"/>' +
      '<path d="M58 48 L44 74 M58 48 L74 74" stroke="#2F7A58"/>' +
      '<path d="M84 44 H102 M96 38 L102 44 L96 50" stroke="#F1BE4B"/>'
    ),
    breath: wrap(
      '<circle cx="60" cy="44" r="28" fill="#EBF3FA" stroke="#2A5C87"/>' +
      '<circle cx="60" cy="44" r="16" stroke="#2A5C87" stroke-dasharray="5 4"/>' +
      '<path d="M60 12 V20 M60 68 V76 M28 44 H36 M84 44 H92" stroke="#F1BE4B"/>'
    )
  };

  function get(id) {
    return svgs[id] || svgs.chest;
  }

  return { get };
})();
