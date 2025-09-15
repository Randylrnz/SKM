"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation"; // Use Next.js router for redirection
import { getAuth, onAuthStateChanged } from "firebase/auth";

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const router = useRouter();

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setIsAuthenticated(true); // User is logged in
      } else {
        setIsAuthenticated(false); // User is not logged in
        router.push("/login"); // Redirect to login page if not authenticated
      }
    });

    // Cleanup the subscription
    return () => unsubscribe();
  }, [router]);

  if (isAuthenticated === null) {
    return <div>Loading...</div>; // You can show a loading indicator until the auth state is determined
  }

  return <>{children}</>; // Render the children if the user is authenticated
};

export default RequireAuth;
