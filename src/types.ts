export interface Profile {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
  location: string;
  bio: string;
  photos: string[];
  personality: string;
  interests: string[];
}

export interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: number;
  status?: 'sent' | 'delivered' | 'read';
  reactions?: { [emoji: string]: number };
  feedback?: 'up' | 'down';
}
