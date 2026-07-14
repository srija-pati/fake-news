export type AppUser = {
  id: string;
  email: string;
  role: "user" | "admin";
  user_metadata?: { full_name?: string | null };
};
