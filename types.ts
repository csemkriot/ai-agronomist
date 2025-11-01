// FIX: Removed self-import of 'Message' that was causing a name collision with the interface defined in this file.
export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  imageUrl?: string;
  imageIsLoading?: boolean;
  suggestions?: string[];
  annotations?: {
    text: string;
    box: {
      x: number;
      y: number;
      width: number;
      height: number;
    }
  }[];
}