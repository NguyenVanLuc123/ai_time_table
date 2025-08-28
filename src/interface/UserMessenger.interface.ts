export interface UserMessenger {
  id: number;
  user_id: String;
  content: string;
  created_at: Date;
  isSave: boolean;
  chat_response_id: string;
}
