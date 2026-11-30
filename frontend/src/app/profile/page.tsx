"use client";

import { FormEvent, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { ProtectedPage } from "@/components/protected-page";
import { apiRequest, type Profile } from "@/lib/api";

export default function ProfilePage() {
  const { session } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!session) return;
    apiRequest<Profile>("/profile/", session.access_token)
      .then(setProfile)
      .catch((error: Error) => setMessage(error.message));
  }, [session]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !profile) return;
    try {
      const updated = await apiRequest<Profile>(
        "/profile/",
        session.access_token,
        "PATCH",
        {
          full_name: profile.full_name,
          phone: profile.phone,
          address: profile.address,
        },
      );
      setProfile(updated);
      setMessage("Profile saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save profile.");
    }
  }

  return (
    <ProtectedPage>
      <main className="content-page">
        <h1>Your profile</h1>
        {profile ? (
          <form className="stack-form profile-form" onSubmit={save}>
            <label>
              Full name
              <input
                value={profile.full_name}
                onChange={(event) =>
                  setProfile({ ...profile, full_name: event.target.value })
                }
              />
            </label>
            <label>
              Phone
              <input
                value={profile.phone}
                onChange={(event) =>
                  setProfile({ ...profile, phone: event.target.value })
                }
              />
            </label>
            <label>
              Address
              <textarea
                value={profile.address}
                onChange={(event) =>
                  setProfile({ ...profile, address: event.target.value })
                }
              />
            </label>
            <button type="submit">Save profile</button>
          </form>
        ) : (
          <p className="status">Loading profile...</p>
        )}
        {message ? <p className="status">{message}</p> : null}
      </main>
    </ProtectedPage>
  );
}
