export interface User {
  id: number;
  username: string;
  last_login_at: Date | null;
  created_at: Date;
  updated_at: Date;
}
