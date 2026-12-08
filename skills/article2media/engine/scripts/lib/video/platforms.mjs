// Coordinates on the 540×960 stage. Platform profiles use margins measured
// against example app screens and are editable independently of export size.
export const VIDEO_PLATFORMS = {
  standard: { left: 30, right: 72, progressTop: 98, capTop: 676 },
  douyin: { left: 66, right: 104, progressTop: 120, capTop: 644 },
  channels: { left: 44, right: 72, progressTop: 98, capTop: 660 },
};

export function videoPlatform(name = 'standard') {
  if (!Object.hasOwn(VIDEO_PLATFORMS, name)) throw new Error(`未知视频平台 ${name}：可选 ${Object.keys(VIDEO_PLATFORMS).join('、')}`);
  const { left, right, progressTop, capTop } = VIDEO_PLATFORMS[name];
  return { name, left, right, progressTop, capTop, capHeight: 64, contentBottom: capTop - 14 };
}
