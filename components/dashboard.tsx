import type { FormEventHandler } from "react";
import type { Account, EventSummary } from "@/lib/client-api";

type DashboardProps = {
  account: Account;
  events: EventSummary[];
  busy: boolean;
  error: string;
  notice: string;
  eventName: string;
  inviteCode: string;
  giftBudget: string;
  giftOptions: string;
  onCreateGroup: FormEventHandler<HTMLFormElement>;
  onJoinGroup: FormEventHandler<HTMLFormElement>;
  onEventNameChange: (value: string) => void;
  onInviteCodeChange: (value: string) => void;
  onGiftBudgetChange: (value: string) => void;
  onGiftOptionsChange: (value: string) => void;
  onOpenEvent: (id: number) => void;
};

export function Dashboard({
  account,
  events,
  busy,
  error,
  notice,
  eventName,
  inviteCode,
  giftBudget,
  giftOptions,
  onCreateGroup,
  onJoinGroup,
  onEventNameChange,
  onInviteCodeChange,
  onGiftBudgetChange,
  onGiftOptionsChange,
  onOpenEvent,
}: DashboardProps) {
  return (
    <section className="dashboard">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">SEU CANTINHO SECRETO</p>
          <h1>
            Oi, {account.displayName}
            <span className="title-heart">♡</span>
          </h1>
          <p className="intro compact">
            Seu próximo momento especial começa aqui.
          </p>
        </div>
        <div className="dashboard-doodle">✿</div>
      </div>
      {error && (
        <p className="feedback error page-feedback" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="feedback success page-feedback" role="status">
          {notice}
        </p>
      )}
      <div className="action-grid">
        <form className="panel action-card" onSubmit={onCreateGroup}>
          <span className="action-icon pink-icon">✦</span>
          <p className="card-kicker">VOCÊ ORGANIZA</p>
          <h2>Comece um grupo</h2>
          <p className="action-description">
            Dê um nome especial ao seu amigo oculto e convide a turma.
          </p>
          <label>
            Nome do grupo
            <input
              value={eventName}
              onChange={(event) => onEventNameChange(event.target.value)}
              placeholder="Ex.: Natal da família ♡"
              maxLength={60}
              required
            />
          </label>
          <label>
            Valor máximo do presente (R$)
            <input
              type="number"
              min="1"
              max="100000"
              step="0.01"
              value={giftBudget}
              onChange={(event) => onGiftBudgetChange(event.target.value)}
              placeholder="Ex.: 50"
              required
            />
          </label>
          <label>
            Possíveis presentes
            <textarea
              value={giftOptions}
              onChange={(event) => onGiftOptionsChange(event.target.value)}
              placeholder="Ex.: livro, chocolate, caneca..."
              maxLength={500}
              required
            />
          </label>
          <button className="primary-button full-button" disabled={busy}>
            Criar grupo →
          </button>
        </form>
        <form className="panel action-card join-card" onSubmit={onJoinGroup}>
          <span className="action-icon mint-icon">♡</span>
          <p className="card-kicker">VOCÊ FOI CONVIDADO</p>
          <h2>Entre com um código</h2>
          <p className="action-description">
            Recebeu um convite? Digite o código e venha participar.
          </p>
          <label>
            Código do grupo
            <input
              value={inviteCode}
              onChange={(event) =>
                onInviteCodeChange(event.target.value.toUpperCase())
              }
              placeholder="Ex.: A1B2C3D4"
              maxLength={8}
              required
            />
          </label>
          <button className="secondary-button full-button" disabled={busy}>
            Entrar no grupo →
          </button>
        </form>
      </div>

      <div className="groups-section">
        <div className="section-title">
          <div>
            <p className="card-kicker">GUARDADOS COM CARINHO</p>
            <h2>Meus grupos</h2>
          </div>
          <span>
            {events.length} {events.length === 1 ? "grupo" : "grupos"}
          </span>
        </div>
        {events.length === 0 ? (
          <div className="empty-state">
            <span>✿</span>
            <p>
              Seus grupos aparecem aqui.
              <br />
              Crie um ou entre com um código de convite.
            </p>
          </div>
        ) : (
          <div className="event-list">
            {events.map((item) => (
              <button
                className="event-row"
                key={item.id}
                onClick={() => onOpenEvent(item.id)}
              >
                <span className="event-flower">✿</span>
                <span className="event-title-wrap">
                  <b>{item.name}</b>
                  <small>
                    {item.participantCount}{" "}
                    {item.participantCount === 1 ? "pessoa" : "pessoas"} · código{" "}
                    {item.inviteCode}
                  </small>
                </span>
                <span className={`status-pill ${item.drawnAt ? "done" : ""}`}>
                  {item.drawnAt ? "Sorteado" : "Aguardando"}
                </span>
                <span className="event-arrow">→</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
