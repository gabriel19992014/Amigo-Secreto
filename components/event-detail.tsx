import type { EventDetails } from "@/lib/client-api";

type EventDetailProps = {
  event: EventDetails;
  busy: boolean;
  error: string;
  notice: string;
  onBack: () => void;
  onCopyInviteCode: () => void;
  onDraw: () => void;
  onConfirm: () => void;
};

export function EventDetail({
  event,
  busy,
  error,
  notice,
  onBack,
  onCopyInviteCode,
  onDraw,
  onConfirm,
}: EventDetailProps) {
  return (
    <section className="event-detail">
      <button className="back-button" onClick={onBack}>
        ← Voltar aos meus grupos
      </button>
      <div className="detail-heading">
        <div>
          <p className="eyebrow">SEU AMIGO OCULTO</p>
          <h1>
            {event.name}
            <span className="title-heart">♡</span>
          </h1>
          <p className="intro compact">
            Um segredo especial, compartilhado com carinho.
          </p>
        </div>
        <div className="invite-box">
          <span>CÓDIGO DO GRUPO</span>
          <strong>{event.inviteCode}</strong>
          <button className="text-button" onClick={onCopyInviteCode}>
            Copiar convite ↗
          </button>
        </div>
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
      <div className="detail-grid">
        <div className="panel participants-panel">
          <div className="panel-heading">
            <div>
              <p className="card-kicker">A TURMA</p>
              <h2>Quem está participando</h2>
            </div>
            <span className="count-pill">
              {event.participants.length} pessoas
            </span>
          </div>
          <ul className="participant-list">
            {event.participants.map((person, index) => (
              <li key={`${person.displayName}-${index}`}>
                <span className={`participant-avatar avatar-${index % 5}`}>
                  {person.displayName.slice(0, 1).toUpperCase()}
                </span>
                <span>{person.displayName}</span>
                {person.confirmed ? (
                  <small>{person.isYou ? "você · confirmou" : "confirmou"}</small>
                ) : (
                  <small>{person.isYou ? "você · aguarda" : "aguarda"}</small>
                )}
              </li>
            ))}
          </ul>
          <div className="gift-rules">
            <p className="card-kicker">REGRAS DO PRESENTE</p>
            <b>
              Valor máximo: R$ {Number(event.giftBudget ?? 0).toFixed(2).replace(".", ",")}
            </b>
            <span>{event.giftOptions}</span>
          </div>
          {!event.drawnAt &&
            !event.participants.find((person) => person.isYou)?.confirmed && (
              <button
                className="secondary-button full-button"
                onClick={onConfirm}
                disabled={busy}
              >
                Confirmar valor e presentes
              </button>
            )}
          {!event.drawnAt && event.isOwner && (
            <button
              className="primary-button full-button draw-button"
              onClick={onDraw}
              disabled={
                busy ||
                event.participants.length < 2 ||
                event.participants.length % 2 !== 0 ||
                event.participants.some((person) => !person.confirmed)
              }
            >
              {busy ? "Sorteando..." : "Fazer o sorteio agora  ✨"}
            </button>
          )}
          {!event.drawnAt && !event.isOwner && (
            <p className="waiting-note">
              Assim que a pessoa organizadora iniciar o sorteio, seu resultado
              aparece aqui.
            </p>
          )}
          {!event.drawnAt &&
            event.isOwner &&
            (event.participants.length < 2 ||
              event.participants.length % 2 !== 0) && (
              <p className="waiting-note">
                {event.participants.length < 2
                  ? "Compartilhe o código do grupo para convidar mais alguém."
                  : "O sorteio precisa de um número par de pessoas online."}
              </p>
            )}
        </div>
        <div className={`secret-card ${event.assignment ? "has-secret" : ""}`}>
          <span className="secret-sparkle">✧</span>
          {event.assignment ? (
            <>
              <p className="card-kicker">SEU SEGREDO ESTÁ AQUI</p>
              <div className="secret-icon">🎁</div>
              <h2>Você tirou...</h2>
              <strong className="secret-name">
                {event.assignment.displayName}
              </strong>
              <p className="secret-caption">Shhh... esse segredo é só seu ♡</p>
            </>
          ) : (
            <>
              <p className="card-kicker">UM POUQUINHO DE MISTÉRIO</p>
              <div className="secret-icon unopened">?</div>
              <h2>
                {event.drawnAt
                  ? "Seu segredo não apareceu"
                  : "Seu presente está esperando"}
              </h2>
              <p className="secret-caption">
                {event.drawnAt
                  ? "Peça para a pessoa organizadora conferir seu acesso."
                  : "Quando o sorteio acontecer, só você vai ver quem tirou."}
              </p>
            </>
          )}
          <span className="secret-bottom">feito com carinho &nbsp; ♡</span>
        </div>
      </div>
    </section>
  );
}
