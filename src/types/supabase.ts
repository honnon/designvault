import type { Database } from './database.generated';

export type PublicTable = keyof Database['public']['Tables'];
export type PublicRow<T extends PublicTable> = Database['public']['Tables'][T]['Row'];
export type PublicInsert<T extends PublicTable> = Database['public']['Tables'][T]['Insert'];
export type PublicUpdate<T extends PublicTable> = Database['public']['Tables'][T]['Update'];
