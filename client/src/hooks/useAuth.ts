import { useQuery } from "@tanstack/react-query";

export function useAuth() {
  // Demo mode enabled for testing - bypasses authentication
  const isDemoMode = true;
  
  if (isDemoMode) {
    return {
      user: { 
        email: "demo@financeai.com", 
        id: "demo-user", 
        name: "Demo User",
        firstName: "John",
        lastName: "Smith"
      },
      isLoading: false,
      isAuthenticated: true,
    };
  }

  const { data: user, isLoading } = useQuery({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
  };
}