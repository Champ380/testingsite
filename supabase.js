import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://oqejihubrffoipiibgue.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9xZWppaHVicmZmb2lwaWliZ3VlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3Njc3NDIsImV4cCI6MjA5MjM0Mzc0Mn0.8cbEJmysQ6sBuqE4lF-eowTn7DWbsZ7ATCOnT-a-4L0";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);