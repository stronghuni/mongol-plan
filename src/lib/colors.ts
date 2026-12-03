// signature color per member — 6 well-separated hues (green·amber·teal·violet·rose·blue)
// index maps to the fixed member order in the seed.
export const MEMBER_COLORS = [
  "#2f8f5f", // 정훈 · emerald green
  "#d98a2b", // 해인 · amber
  "#1f9aa8", // 훈무 · teal
  "#8a4fb0", // 동선 · violet
  "#d24d76", // 희윤 · rose
  "#3f6fd1", // 대한 · blue
];

export function memberColor(member: string, members: string[]) {
  const i = members.indexOf(member);
  return MEMBER_COLORS[(i < 0 ? 0 : i) % MEMBER_COLORS.length];
}
