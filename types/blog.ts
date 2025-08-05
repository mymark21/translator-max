export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  category: string;
  tags?: string[];
  coverImage?: string;
  excerpt?: string;
  content: string;
}