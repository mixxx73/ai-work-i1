import React from 'react';
import { useAuth } from '../auth/useAuth';
import type { User } from '@client/index';

export const Profile: React.FC = () => {
  const { client } = useAuth();
  const [user, setUser] = React.useState<User | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    client
      .me()
      .then(setUser)
      .catch((e) => setError(e?.message || 'Failed to load profile'));
  }, [client]);

  if (error) return <div style={{ color: 'red' }}>{error}</div>;
  if (!user) return <div>Loading profile…</div>;

  return (
    <section style={{ marginTop: 16 }}>
      <h2>Your Profile</h2>
      <div style={{ border: '1px solid #ddd', borderRadius: 8, padding: 12, maxWidth: 480 }}>
        <div><strong>Name:</strong> {user.name}</div>
        <div><strong>Email:</strong> {user.email}</div>
        <div><strong>User ID:</strong> {user.id}</div>
      </div>
    </section>
  );
};

