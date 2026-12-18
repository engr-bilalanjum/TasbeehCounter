export type Tasbeeh = {
  id: string; title: string; arabic?: string; transliteration?: string; meaning?: string;
  notes?: string; target?: number; category?: string; lifetime: number; createdAt: string; archived?: boolean;
};
export type Session = {
  id: string; tasbeehId: string; title: string; count: number; target?: number;
  startedAt: string; endedAt?: string; status: 'active' | 'completed' | 'ended';
};
export type AppData = { tasbeehs: Tasbeeh[]; sessions: Session[]; activeSessionId: string | null };
