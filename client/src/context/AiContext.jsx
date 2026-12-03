import { createContext, useContext, useState } from 'react';
import { useAuth } from './AuthContext';

const AiContext = createContext(null);

function InMemoryConnection({ children }) {
  const [connection, setConnection] = useState(null);
  return (
    <AiContext.Provider value={{ connection, setConnection }}>
      {children}
    </AiContext.Provider>
  );
}

export function AiProvider({ children }) {
  const { user } = useAuth();
  return <InMemoryConnection key={user?._id || 'signed-out'}>{children}</InMemoryConnection>;
}

export const useAi = () => useContext(AiContext);
