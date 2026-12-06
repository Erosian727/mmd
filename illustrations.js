'use strict';
const Illustrations = (() => {
  // 统一画布 120×88，圆头圆角线条，颜色全部走 CSS 变量以适配明暗主题
  const wrap = (cls, inner) =>
    `<svg class="${cls}" viewBox="0 0 120 88" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

  // 柔和的地面投影与背景圆晕，让人物不悬空、画面更有层次
  const BACKDROP = '<ellipse cx="60" cy="46" rx="46" ry="34" fill="var(--soft)" stroke="none" opacity=".55"/>';
  const GROUND = '<ellipse cx="60" cy="79" rx="34" ry="3.2" fill="var(--line)" stroke="none" opacity=".7"/>';

  const CHAIR = '<path d="M28 48 H56 V76 M28 24 V76 M56 48 V76" stroke-opacity="0.42"/>';
  const BODY_SIT =
    '<circle cx="42" cy="24" r="7" fill="var(--card)"/>' +
    '<path d="M42 32 V52 H60 L64 74"/>';

  const svgs = {
    neckStretch: wrap(
      'ill-neckStretch',
      BACKDROP +
      '<path d="M40 66 Q60 50 80 66" stroke="var(--brand)"/>' +
      '<g class="anim-neck-tilt">' +
      '<circle cx="60" cy="32" r="11" fill="var(--card)" stroke="var(--brand)"/>' +
      '<path d="M74 28 Q78 20 66 22" stroke="var(--brand)"/>' +
      '</g>' +
      '<path class="anim-neck-pull" d="M84 26 Q92 34 86 44" stroke="var(--sun)"/>'
    ),
    backArch: wrap(
      'ill-backArch',
      BACKDROP + GROUND + CHAIR +
      '<g class="anim-back-spine">' +
      '<circle cx="44" cy="22" r="7" fill="var(--card)" stroke="var(--brand)"/>' +
      '<path d="M44 30 Q36 42 44 52 H60 L64 74" stroke="var(--brand)"/>' +
      '<path d="M44 38 L58 48" stroke="var(--brand)"/>' +
      '</g>' +
      '<path class="anim-back-wave" d="M22 36 Q16 42 22 48" stroke="var(--sun)"/>'
    ),
    wallPush: wrap(
      'ill-wallPush',
      BACKDROP + GROUND +
      '<path d="M88 18 V76" stroke-opacity="0.45"/>' +
      '<g class="anim-wall-body">' +
      '<circle cx="56" cy="24" r="7" fill="var(--card)" stroke="var(--brand)"/>' +
      '<path d="M56 32 L46 54 L36 74 M46 54 L56 74 M54 38 L86 38" stroke="var(--brand)"/>' +
      '</g>' +
      '<path class="anim-wall-nudge" d="M68 24 H80 M76 20 L80 24 L76 28" stroke="var(--sun)"/>'
    ),
    briskWalk: wrap(
      'ill-briskWalk',
      BACKDROP + GROUND +
      '<g class="anim-brisk-torso">' +
      '<circle cx="58" cy="19" r="7" fill="var(--card)" stroke="var(--brand)"/>' +
      '<path d="M58 27 L55 47" stroke="var(--brand)"/>' +
      '</g>' +
      '<g class="anim-brisk-a">' +
      '<path d="M56 33 L40 42 M55 47 L76 74" stroke="var(--brand)"/>' +
      '</g>' +
      '<g class="anim-brisk-b">' +
      '<path d="M56 33 L74 39 M55 47 L40 74" stroke="var(--brand)"/>' +
      '</g>' +
      '<g class="anim-nudge-right">' +
      '<path d="M84 36 H102 M88 46 H104 M98 40 L104 46 L98 52" stroke="var(--sun)"/>' +
      '</g>'
    ),
    hand: wrap(
      'ill-hand',
      BACKDROP +
      '<path d="M34 52 Q52 68 72 56" fill="var(--soft)" stroke="var(--brand)"/>' +
      '<g class="anim-hand-fingers">' +
      '<path d="M34 52 V32 M44 50 V24 M54 50 V22 M64 52 V26 M74 56 L84 42" stroke="var(--brand)"/>' +
      '</g>' +
      '<g class="anim-hand-glow">' +
      '<path d="M22 24 L14 18 M92 26 L100 20" stroke="var(--sun)"/>' +
      '</g>'
    ),
    shoulder: wrap(
      'ill-shoulder',
      BACKDROP + GROUND + CHAIR + BODY_SIT +
      '<g class="anim-shoulder-arm">' +
      '<path d="M42 36 L58 38" stroke="var(--brand)"/>' +
      '<circle cx="42" cy="36" r="2.5" fill="var(--brand)" stroke="none"/>' +
      '</g>' +
      '<g class="anim-spin-slow">' +
      '<path d="M56 26 A11 11 0 1 1 48 44" stroke="var(--sun)"/>' +
      '<path d="M45 41 L48 45 L53 43" stroke="var(--sun)"/>' +
      '</g>'
    ),
    neck: wrap(
      'ill-neck',
      BACKDROP +
      '<path d="M44 64 Q60 48 76 64" stroke="var(--brand)"/>' +
      '<g class="anim-neck-head">' +
      '<circle cx="60" cy="30" r="11" fill="var(--card)" stroke="var(--brand)"/>' +
      '<circle cx="56" cy="29" r="1.4" fill="var(--brand)" stroke="none"/>' +
      '<circle cx="64" cy="29" r="1.4" fill="var(--brand)" stroke="none"/>' +
      '</g>' +
      '<path class="anim-neck-l" d="M34 28 Q26 30 32 36" stroke="var(--sun)"/>' +
      '<path class="anim-neck-r" d="M86 28 Q94 30 88 36" stroke="var(--sun)"/>'
    ),
    chest: wrap(
      'ill-chest',
      BACKDROP + GROUND + CHAIR + BODY_SIT +
      '<circle class="anim-chest-glow" cx="42" cy="38" r="7" fill="var(--soft)" stroke="none"/>' +
      '<g class="anim-chest-l">' +
      '<path d="M42 36 L24 28" stroke="var(--brand)"/>' +
      '<path d="M18 24 L24 28" stroke="var(--sun)"/>' +
      '</g>' +
      '<g class="anim-chest-r">' +
      '<path d="M42 36 L68 28" stroke="var(--brand)"/>' +
      '<path d="M76 24 L68 28" stroke="var(--sun)"/>' +
      '</g>'
    ),
    kneeLift: wrap(
      'ill-kneeLift',
      BACKDROP + GROUND + CHAIR +
      '<circle cx="42" cy="22" r="7" fill="var(--card)"/><path d="M42 30 V50 H58 L58 74"/>' +
      '<g class="anim-knee-leg">' +
      '<path d="M44 50 L66 42 L68 62" stroke="var(--brand)"/>' +
      '</g>' +
      '<g class="anim-float-up">' +
      '<path d="M78 46 V32 M74 36 L78 32 L82 36" stroke="var(--sun)"/>' +
      '</g>'
    ),
    ankle: wrap(
      'ill-ankle',
      BACKDROP + GROUND + CHAIR + BODY_SIT +
      '<g class="anim-ankle-foot">' +
      '<path d="M64 74 L78 72" stroke="var(--brand)"/>' +
      '</g>' +
      '<g class="anim-ankle-ring">' +
      '<circle cx="86" cy="64" r="9" stroke="var(--sun)" stroke-dasharray="4 3"/>' +
      '<path d="M92 58 L95 63 L90 65" stroke="var(--sun)"/>' +
      '</g>'
    ),
    legPoint: wrap(
      'ill-legPoint',
      BACKDROP + GROUND + CHAIR +
      '<circle cx="40" cy="22" r="7" fill="var(--card)"/><path d="M40 30 V50 L82 48" stroke="var(--brand)"/>' +
      '<g class="anim-leg-toe">' +
      '<path d="M82 48 L84 36" stroke="var(--sun)"/>' +
      '</g>' +
      '<path class="anim-leg-arrow" d="M92 42 L85 33 L78 39" stroke="var(--sun)"/>'
    ),
    tiptoe: wrap(
      'ill-tiptoe',
      BACKDROP + GROUND +
      '<path d="M24 44 H42 V76 M24 24 V76" stroke-opacity="0.42"/>' +
      '<g class="anim-tiptoe-body">' +
      '<circle cx="66" cy="20" r="7" fill="var(--card)"/><path d="M66 28 V52 L62 72 L72 72 M66 36 L42 42" stroke="var(--brand)"/>' +
      '</g>' +
      '<g class="anim-float-up">' +
      '<path d="M84 68 V54 M80 58 L84 54 L88 58" stroke="var(--sun)"/>' +
      '</g>'
    ),
    miniSquat: wrap(
      'ill-miniSquat',
      BACKDROP + GROUND +
      '<path d="M24 44 H42 V76 M24 24 V76" stroke-opacity="0.42"/>' +
      '<g class="anim-squat-body">' +
      '<circle cx="64" cy="24" r="7" fill="var(--card)"/><path d="M64 32 L72 52 L62 64 L66 76 M64 38 L42 44" stroke="var(--brand)"/>' +
      '</g>' +
      '<g class="anim-float-down">' +
      '<path d="M86 38 V52 M82 48 L86 52 L90 48" stroke="var(--sun)"/>' +
      '</g>'
    ),
    walk: wrap(
      'ill-walk',
      BACKDROP + GROUND +
      '<g class="anim-walk-torso">' +
      '<circle cx="58" cy="20" r="7" fill="var(--card)"/><path d="M58 28 V48" stroke="var(--brand)"/>' +
      '</g>' +
      '<g class="anim-walk-a">' +
      '<path d="M58 34 L44 44 M58 48 L74 74" stroke="var(--brand)"/>' +
      '</g>' +
      '<g class="anim-walk-b">' +
      '<path d="M58 34 L72 42 M58 48 L44 74" stroke="var(--brand)"/>' +
      '</g>' +
      '<g class="anim-nudge-right">' +
      '<path d="M84 44 H102 M96 38 L102 44 L96 50" stroke="var(--sun)"/>' +
      '</g>'
    ),
    breath: wrap(
      'ill-breath',
      '<circle class="anim-breath-outer" cx="60" cy="44" r="28" fill="var(--calm-soft)" stroke="var(--calm)"/>' +
      '<circle class="anim-breath-inner" cx="60" cy="44" r="16" stroke="var(--calm)" stroke-dasharray="5 4"/>' +
      '<path d="M60 12 V20 M60 68 V76 M28 44 H36 M84 44 H92" stroke="var(--sun)"/>'
    )
  };

  const cues = {
    neckStretch: '轻倾停十秒 · 换边慢慢松',
    backArch: '吐气轻弓背 · 吸气展胸肩',
    wallPush: '稳扶墙面 · 轻推不憋气',
    briskWalk: '步子放稳 · 微微出汗就好',
    hand: '慢慢张开 · 轻轻握拳',
    shoulder: '耸肩向后 · 慢慢画圈',
    neck: '向左轻看 · 向右轻看',
    chest: '吸气打开 · 呼气合拢',
    kneeLift: '左腿轻抬 · 右腿轻抬',
    ankle: '脚尖画圈 · 换边慢慢转',
    legPoint: '脚尖回勾 · 停3秒放下',
    tiptoe: '扶稳轻踮 · 缓缓落下',
    miniSquat: '膝盖微弯 · 稳稳站起',
    walk: '步子放慢 · 稳稳向前',
    breath: '吸4秒 · 停2秒 · 吐6秒'
  };

  function get(id) {
    return svgs[id] || svgs.chest;
  }

  function cue(id) {
    return cues[id] || '';
  }

  return { get, cue };
})();
