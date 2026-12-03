import { Redis } from "@upstash/redis";
import type { ListState, Op, Item, ItineraryDay } from "./types";
import { applyOp, rid } from "./apply";

const KEY = "mongolia:list";

/** Upstash env from a direct integration or the Vercel-provisioned KV vars. */
function redisFromEnv(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (url && token) return new Redis({ url, token });
  return null;
}

const redis = redisFromEnv();

/** Dev fallback so the app runs before a DB is wired. Not shared across processes. */
const g = globalThis as unknown as { __mongoliaList?: ListState };

function seed(): ListState {
  const mk = (name: string, category: string): Item => ({
    id: rid(),
    name,
    done: false,
    assignees: [],
    category,
  });
  const day = (
    title: string,
    entries: [string, string][],
    lodging = "",
    meals = ""
  ): ItineraryDay => ({
    id: rid(),
    title,
    entries: entries.map(([time, text]) => ({ id: rid(), time, text })),
    lodging,
    meals,
  });
  const CAMP_R = "여행자 캠프 · 전기 제한 · 샤워 제한 · 인터넷 O";
  const CAMP_O = "여행자 캠프 · 전기 O · 샤워 O · 인터넷 O";
  return {
    members: ["정훈", "해인", "훈무", "동선", "희윤", "대한"],
    personal: [],
    // 공유: 함께 쓰는 짐 (담당 정하기)
    shared: [
      mk("물티슈 / 휴지 (대량)", "위생"),
      mk("샤워바구니 (물 담는 용도)", "위생"),
      mk("공용 상비약 (멀미·감기·소화제·모기기피)", "상비약"),
      mk("접이식 전기포트 (컵라면용)", "취사·식사"),
      mk("양념 (쯔유·와사비·고추장·김)", "취사·식사"),
      mk("나무젓가락", "취사·식사"),
      mk("일회용 접시", "취사·식사"),
      mk("비닐봉지 (넉넉히)", "잡화"),
      mk("우산 (비·햇빛 가림용)", "잡화"),
      mk("장바구니 (차량용)", "잡화"),
      mk("어댑터 / 멀티탭", "전자·전기"),
      mk("블루투스 스피커", "전자·전기"),
      // 블로그 분석으로 추가한 공용템
      mk("차량용 충전기 / 인버터", "전자·전기"),
      mk("여분 보조배터리 (공용)", "전자·전기"),
      mk("태양광 랜턴 / 무드등", "전자·전기"),
      mk("헤드랜턴 여분", "전자·전기"),
      mk("바가지 2개 (수압 약할 때)", "위생"),
      mk("드라이샴푸 (물 없이)", "위생"),
      mk("손소독제 (대용량)", "위생"),
      mk("키친타월 (대량)", "위생"),
      mk("홈키파 모기향", "상비약"),
      mk("컵라면 · 즉석밥", "취사·식사"),
      mk("종이컵 · 일회용 수저", "취사·식사"),
      mk("나눠먹을 간식 (초콜릿·젤리)", "취사·식사"),
      mk("대형 압축팩", "잡화"),
      mk("큰 지퍼백 (대량)", "잡화"),
      mk("쓰레기봉투 (대량)", "잡화"),
      mk("판초 우의 여분", "잡화"),
      mk("카드 / 보드게임", "기타"),
      mk("삼각대 (별사진)", "기타"),
      mk("폴라로이드 / 필름", "기타"),
    ],
    expenses: [],
    // 울란바토르 도착 + 고비 6박7일 (Leaders Tour) — 일정표 그대로
    itinerary: [
      day(
        "1일차 · 울란바토르 도착",
        [
          ["16:00", "칭기즈칸 국제공항 도착"],
          ["17:00", "숙소 이동 (약 1시간)"],
          ["18:30", "국영백화점 쇼핑 · 장보기"],
          ["20:00", "샤브샤브 저녁"],
        ],
        "울란바토르 시내 호텔",
        "저녁 샤브샤브"
      ),
      day(
        "2일차 · 차강소브라가 · 이동 7시간 · 450km",
        [
          ["08:00", "가이드 접선 후 여행 시작"],
          ["12:00", "이동 중 점심식사"],
          ["15:00", "차강소브라가 도착 · 침식지형 트래킹"],
          ["18:00", "숙소 도착 · 저녁식사 및 휴식"],
        ],
        CAMP_R,
        "아침 X · 점심 현지식당 · 저녁 캠프식"
      ),
      day(
        "3일차 · 욜링암 · 이동 4시간 · 300km",
        [
          ["08:00", "아침식사 후 욜링암 협곡으로 출발"],
          ["12:00", "점심식사"],
          ["14:30", "욜링암 얼음협곡 승마 트래킹"],
          ["17:00", "숙소 도착 · 저녁식사 및 휴식"],
        ],
        CAMP_O,
        "아침 캠프식 · 점심 현지식당 · 저녁 캠프식"
      ),
      day(
        "4일차 · 홍고린엘스 · 이동 5시간 · 250km",
        [
          ["08:00", "아침식사 후 홍고린엘스로 출발"],
          ["12:00", "점심식사"],
          ["14:00", "고비사막 유목민 게르 방문 (유목민 체험)"],
          ["16:00", "홍고린엘스 석양투어 (선셋투어 · 모래썰매 · 낙타체험)"],
          ["18:00", "숙소 도착 · 저녁식사 및 휴식"],
        ],
        CAMP_R,
        "아침 캠프식 · 점심 현지식당 · 저녁 캠프식"
      ),
      day(
        "5일차 · 바양작 · 이동 6시간 · 300km",
        [
          ["08:00", "아침식사 후 바양작으로 출발"],
          ["12:00", "점심식사"],
          ["15:00", "바양작(불타는 절벽) 도착 후 트래킹 · 전시/영상 관람"],
          ["18:00", "숙소 도착 · 저녁식사 및 휴식"],
          ["20:00", "캠프파이어/샹즐샬라티 (현지 상황에 따라 진행)"],
        ],
        CAMP_O,
        "아침 캠프식 · 점심 현지식당 · 저녁 캠프식"
      ),
      day(
        "6일차 · 바가즈린촐로 · 이동 8시간 · 500km",
        [
          ["08:00", "아침식사 후 바가즈린촐로로 출발"],
          ["12:00", "이동 중 점심식사"],
          ["16:00", "바가즈린촐로 트래킹 (동굴 · 눈에 좋아지는 약수 등)"],
          ["19:00", "숙소 도착 · 저녁식사 및 휴식"],
        ],
        CAMP_R,
        "아침 캠프식 · 점심 현지식당 · 저녁 캠프식"
      ),
      day(
        "7일차 · 테를지 · 이동 5시간 · 300km",
        [
          ["08:00", "아침식사 후 테를지로 출발"],
          ["12:00", "이동 중 점심식사"],
          ["17:00", "칭기즈칸 기마동상 (박물관)"],
          ["20:00", "숙소 도착 · 저녁식사 및 휴식"],
        ],
        CAMP_O,
        "아침 캠프식 · 점심 현지식당 · 저녁 캠프식"
      ),
      day(
        "8일차 · 칭기즈칸 공항 · 이동 2시간 · 70km",
        [
          ["08:00", "아침식사 후 테를지 투어 · 승마체험 · 독수리체험"],
          ["10:30", "거북바위 트래킹 (기념품샵)"],
          ["12:00", "점심식사"],
          ["14:00", "칭기즈칸 공항 도착 후 투어 종료"],
        ],
        "숙소 미포함",
        "아침 캠프식 · 점심 현지식당 · 저녁 X"
      ),
    ],
    updatedAt: 0,
  };
}

function normalize(s: ListState): ListState {
  if (!Array.isArray(s.expenses)) s.expenses = [];
  for (const e of s.expenses) {
    if (!Array.isArray(e.participants)) e.participants = [];
    if (e.currency !== "MNT" && e.currency !== "USD" && e.currency !== "KRW")
      e.currency = "MNT";
  }
  if (!Array.isArray(s.itinerary)) s.itinerary = [];
  for (const d of s.itinerary) {
    if (!Array.isArray(d.entries)) d.entries = [];
    if (typeof d.lodging !== "string") d.lodging = "";
    if (typeof d.meals !== "string") d.meals = "";
  }
  for (const list of [s.personal, s.shared])
    for (const it of list) if (!it.category) it.category = "기타";
  return s;
}

export async function getState(): Promise<ListState> {
  if (redis) {
    const s = await redis.get<ListState>(KEY);
    if (s) return normalize(s);
    const fresh = seed();
    await redis.set(KEY, fresh);
    return fresh;
  }
  if (!g.__mongoliaList) g.__mongoliaList = seed();
  return normalize(g.__mongoliaList);
}

async function save(s: ListState): Promise<void> {
  s.updatedAt = Date.now();
  if (redis) await redis.set(KEY, s);
  else g.__mongoliaList = s;
}

/** read-modify-write against the current backend. */
export async function mutate(op: Op): Promise<ListState> {
  const current = await getState();
  const next = applyOp(current, op);
  await save(next);
  return next;
}
