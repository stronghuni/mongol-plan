export type Section = "personal" | "shared";

export type Item = {
  id: string;
  name: string;
  done: boolean;
  /** only meaningful for shared items */
  assignees: string[];
  /** grouping bucket, e.g. 위생 / 취사·식사 */
  category: string;
};

export type Currency = "MNT" | "USD" | "KRW";

export type Expense = {
  id: string;
  desc: string;
  amount: number; // in `currency` units
  currency: Currency;
  /** members this expense applies to; empty = everyone */
  participants: string[];
};

export type ItineraryEntry = {
  id: string;
  time: string;
  text: string;
};

export type ItineraryDay = {
  id: string;
  title: string;
  entries: ItineraryEntry[];
  lodging: string; // 숙소
  meals: string; // 식사
};

export type ListState = {
  members: string[];
  personal: Item[];
  shared: Item[];
  expenses: Expense[];
  itinerary: ItineraryDay[];
  updatedAt: number;
};

export type Op =
  | { type: "add_member"; name: string }
  | { type: "remove_member"; name: string }
  | { type: "add_item"; section: Section; name: string; category?: string }
  | { type: "remove_item"; section: Section; id: string }
  | { type: "restore_item"; section: Section; item: Item }
  | { type: "toggle_item"; section: Section; id: string }
  | { type: "rename_item"; section: Section; id: string; name: string }
  | { type: "set_item_category"; section: Section; id: string; category: string }
  | { type: "add_assignee"; id: string; member: string }
  | { type: "remove_assignee"; id: string; member: string }
  | {
      type: "add_expense";
      desc: string;
      amount: number;
      currency: Currency;
      participants: string[];
    }
  | { type: "remove_expense"; id: string }
  | { type: "restore_expense"; expense: Expense }
  | { type: "update_expense"; id: string; desc?: string; amount?: number }
  | { type: "set_expense_currency"; id: string; currency: Currency }
  | { type: "add_participant"; id: string; member: string }
  | { type: "remove_participant"; id: string; member: string }
  | { type: "add_day"; title: string }
  | { type: "remove_day"; id: string }
  | { type: "restore_day"; day: ItineraryDay; index: number }
  | { type: "rename_day"; id: string; title: string }
  | { type: "update_day"; id: string; lodging?: string; meals?: string }
  | { type: "add_entry"; dayId: string; time: string; text: string }
  | { type: "remove_entry"; dayId: string; id: string }
  | {
      type: "update_entry";
      dayId: string;
      id: string;
      time?: string;
      text?: string;
    };
