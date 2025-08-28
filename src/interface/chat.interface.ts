export interface ChatResponse {
  id: string;
  user_id: String;
  content_description: string[];
  content: string;
  created_at: Date;
  isSave: boolean;
  table_number: number;
}
