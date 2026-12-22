"use client";

import { useCallback, useEffect, useState } from "react";
import { readProfile, writeProfile, type Profile } from "@/lesson/store";

/** Who's learning, from localStorage. `loaded` is false until the browser has been asked. */
export function useProfile() {
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    setProfileState(readProfile());
    setLoaded(true);
  }, []);
  const setProfile = useCallback((p: Profile) => {
    setProfileState(p);
    writeProfile({ ...p, name: p.name.slice(0, 40) });
  }, []);
  return { profile, setProfile, loaded };
}
