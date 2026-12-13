export interface NoteItem {
  id: number;
  content: string;
  created_at: number;
  updated_at: number;
}

export interface ReminderItem {
  id: number;
  title: string;
  due_at: number;
  formatted_due: string;
  status: "active" | "due" | "dismissed";
}

export interface ParsedReminder {
  title: string;
  due_at: number;
  formatted_due: string;
}
