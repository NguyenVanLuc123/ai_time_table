export interface TimeTableResponse {
  description?: string;
  time_table?: TimeTableDay[];
  error?: string;
}

export interface TimeTableDay {
  period: string; // Ví dụ: "June"
  week: number; // Từ 1 đến 4
  date: string; // Định dạng: "YYYY-MM-DD"
  day_label: string; // Ví dụ: "Monday", "Tuesday"
  sessions: Session[];
}

export interface Session {
  session_number: number; // Bắt đầu từ 1 mỗi ngày
  subject: string; // Ví dụ: "AI"
  start_time: string; // "HH:mm"
  end_time: string; // "HH:mm"
  title: string; // Tiêu đề bài học
  description: string; // Mô tả nội dung buổi học
  learning_method: string; // Ví dụ: "Theory and discussion"
  content: string[]; // Danh sách chủ đề
  materials: string[]; // Danh sách link tài liệu (cùng số lượng với content)
  exercises: string[]; // Danh sách bài tập
}

export interface time_table {
  id: string;
  table_number: number;
  period: string; // Ví dụ: "June"
  week: number; // Từ 1 đến 4
  date: Date;
  dayLabel: string; // Ví dụ: "Monday", "Tuesday"
  user_id: String;
  sessions: Session[];
}
