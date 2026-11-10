import { useState } from "react";
import AuthContext from "./auth-context";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem("token");
    const usuarioSalvo = localStorage.getItem("usuario");

    if (!token || !usuarioSalvo) return null;

    try {
      return JSON.parse(usuarioSalvo);
    } catch (e) {
      console.error("Erro ao ler dados do utilizador:", e);
      return null;
    }
  });
  const [logado, setLogado] = useState(() =>
    Boolean(localStorage.getItem("token")),
  );

  const loading = false;

  const login = (data) => {
    if (data?.token) {
      localStorage.setItem("token", data.token);

      const dadosUtilizador = data.usuario ||
        data.user || { email: data.email };
      localStorage.setItem("usuario", JSON.stringify(dadosUtilizador));

      setUser(dadosUtilizador);
      setLogado(true);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");
    setUser(null);
    setLogado(false);
  };

  return (
    <AuthContext.Provider value={{ user, logado, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
