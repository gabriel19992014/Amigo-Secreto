import type { FormEventHandler } from "react";

type AuthScreenProps = {
  busy: boolean;
  error: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
};

export function AuthScreen({
  busy,
  error,
  onSubmit,
}: AuthScreenProps) {
  return (
    <section className="welcome-grid">
      <div className="welcome-copy">
        <span className="eyebrow">
          <span className="tiny-star">✦</span> UM SEGREDO BOM DE GUARDAR
        </span>
        <h1>
          Presentes com
          <br />
          um toque de <em>mistério.</em>
        </h1>
        <p className="intro">
          Reúna quem você gosta, sorteie na hora e descubra seu amigo oculto. O seu
          segredo fica só com você.
        </p>
        <div className="promise-list">
          <div>
            <span className="promise-icon">♡</span>
            <span>
              <b>Entre usando um nome único</b>
              <small>Todo mundo precisa escolher um nome diferente.</small>
            </span>
          </div>
          <div>
            <span className="promise-icon">✿</span>
            <span>
              <b>O sorteio tem regras claras</b>
              <small>É necessário número par e todos confirmarem o valor.</small>
            </span>
          </div>
          <div>
            <span className="promise-icon">✧</span>
            <span>
              <b>Seu resultado é secreto e temporário</b>
              <small>Ninguém vê o sorteio dos outros e o resultado não pode ser consultado depois.</small>
            </span>
          </div>
        </div>
        <div className="home-warning" role="note">
          <b>Atenção: memorize seu nome</b>
          <span>
            Não há login ou recuperação de conta. Ao término do sorteio,
            todas as contas e os dados são apagados permanentemente.
            Depois disso, não será possível visualizar novamente quem você tirou.
          </span>
        </div>
        <div className="floating-note">
          <span>feito com carinho</span>
          <b>♡</b>
        </div>
      </div>

      <div className="auth-card">
        <div className="card-flower">✿</div>
        <p className="card-kicker">
          VAMOS COMEÇAR
        </p>
        <h2>
          Entre no sorteio
        </h2>
        <p className="form-subtitle">
          Digite seu nome e memorize: não há conta para entrar depois.
        </p>
        <form onSubmit={onSubmit} className="form-stack">
          <label>
            Seu nome
            <input
              name="displayName"
              placeholder="Ex.: estrelinha, Lili..."
              minLength={2}
              maxLength={40}
              autoComplete="name"
              required
            />
          </label>
          {error && (
            <p className="feedback error" role="alert">
              {error}
            </p>
          )}
          <button className="primary-button full-button" disabled={busy}>
            {busy ? "Só um instantinho..." : "Entrar no sorteio  →"}
          </button>
        </form>
        <div className="card-footer">
          ✧ &nbsp; um presente para guardar na memória &nbsp; ✧
        </div>
      </div>
    </section>
  );
}
