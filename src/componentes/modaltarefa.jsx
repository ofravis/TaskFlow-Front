import { useState, useEffect } from "react";
import styles from "./modaltarefa.module.css";
import axios from "axios";

function ModalTarefa({
  aberto,
  onFechar,
  onSalvar,
  tarefa = null,
  coluna = "afazer",
  erro = "",
}) {
  const [texto, setTexto] = useState(() => tarefa?.texto || "");
  const [cep, setCep] = useState(() => tarefa?.cep || tarefa?.CEP || "");
  const [cidade, setCidade] = useState(
    () => tarefa?.cidade || tarefa?.localidade || "",
  );
  const [prioridade, setPrioridade] = useState(
    () => tarefa?.prioridade || "media",
  );
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    function handleTecla(e) {
      if (e.key === "Escape" && !salvando) onFechar();
    }
    document.addEventListener("keydown", handleTecla);
    return () => document.removeEventListener("keydown", handleTecla);
  }, [aberto, onFechar, salvando]);

  async function consultarCidade(cepDigitado) {
    if (cepDigitado.trim().length < 8) return;
    try {
      const { data } = await axios.get(
        `https://viacep.com.br/ws/${cepDigitado}/json/`,
      );
      if (!data.erro) setCidade(data.localidade + "/" + data.uf);
    } catch (e) {
      console.error("Erro ao consultar CEP:", e);
    }
  }

  async function handleSalvar() {
    if (texto.trim() === "" || salvando) return;

    setSalvando(true);
    try {
      const resultado = await onSalvar({
        id: tarefa?.id,
        texto,
        cidade,
        localidade: cidade,
        cep,
        CEP: cep,
        prioridade,
        coluna: tarefa?.coluna || coluna,
      });
      if (resultado !== false) onFechar();
    } finally {
      setSalvando(false);
    }
  }

  if (!aberto) return null;

  return (
    <div
      className={styles.overlay}
      onClick={() => {
        if (!salvando) onFechar();
      }}
    >
      <div className={styles.card} onClick={(e) => e.stopPropagation()}>
        <h2>{tarefa ? "Editar tarefa" : "Nova tarefa"}</h2>
        <input
          placeholder="Texto da tarefa"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <input
          placeholder="CEP (opcional)"
          value={cep}
          onChange={(e) => {
            setCep(e.target.value);
            consultarCidade(e.target.value);
          }}
        />
        {cidade && <p className={styles.cidade}>{cidade}</p>}
        <select
          value={prioridade}
          onChange={(e) => setPrioridade(e.target.value)}
        >
          <option value="alta">🔴Alta</option>
          <option value="media">🟡Média</option>
          <option value="baixa">🟢Baixa</option>
        </select>
        {erro && (
          <p role="alert" style={{ color: "#EF4444", fontWeight: "bold" }}>
            {erro}
          </p>
        )}
        <div className={styles.botoes}>
          <button onClick={onFechar} disabled={salvando}>
            Cancelar
          </button>
          <button onClick={handleSalvar} disabled={salvando}>
            {salvando ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalTarefa;
