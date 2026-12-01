"use client";

import { AuthScreen } from "@/components/auth-screen";
import { Dashboard } from "@/components/dashboard";
import { EventDetail } from "@/components/event-detail";
import { useAmigoOculto } from "@/hooks/use-amigo-oculto";

export default function Home() {
  const amigoOculto = useAmigoOculto();

  if (amigoOculto.loading) {
    return (
      <main className="loading-screen">
        <span className="brand-mark">✳</span>
        <p>Preparando uma surpresa...</p>
      </main>
    );
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="/" aria-label="Amigo Secreto, início">
          <span className="brand-mark">✳</span>
          <span>
            amigo<span className="brand-light">secreto</span>
          </span>
        </a>
        {amigoOculto.account && (
          <div className="account-menu">
            <span className="avatar">
              {amigoOculto.account.displayName.slice(0, 1).toUpperCase()}
            </span>
            <span className="account-name">
              {amigoOculto.account.displayName}
            </span>
            <button
              className="text-button"
              onClick={amigoOculto.logout}
              disabled={amigoOculto.busy}
            >
              Sair
            </button>
          </div>
        )}
      </header>

      <div className="page-wrap">
        {!amigoOculto.account ? (
          <AuthScreen
            busy={amigoOculto.busy}
            error={amigoOculto.error}
            onSubmit={amigoOculto.submitAuth}
          />
        ) : amigoOculto.selected ? (
          <EventDetail
            event={amigoOculto.selected}
            busy={amigoOculto.busy}
            error={amigoOculto.error}
            notice={amigoOculto.notice}
            onBack={amigoOculto.closeEvent}
            onCopyInviteCode={amigoOculto.copyInviteCode}
            onDraw={amigoOculto.drawNow}
            onConfirm={amigoOculto.confirmRules}
          />
        ) : (
          <Dashboard
            account={amigoOculto.account}
            events={amigoOculto.events}
            busy={amigoOculto.busy}
            error={amigoOculto.error}
            notice={amigoOculto.notice}
            eventName={amigoOculto.eventName}
            inviteCode={amigoOculto.inviteCode}
            giftBudget={amigoOculto.giftBudget}
            giftOptions={amigoOculto.giftOptions}
            onCreateGroup={(event) =>
              amigoOculto.submitGroup(event, "create")
            }
            onJoinGroup={(event) => amigoOculto.submitGroup(event, "join")}
            onEventNameChange={amigoOculto.setEventName}
            onInviteCodeChange={amigoOculto.setInviteCode}
            onGiftBudgetChange={amigoOculto.setGiftBudget}
            onGiftOptionsChange={amigoOculto.setGiftOptions}
            onOpenEvent={(id) => void amigoOculto.openEvent(id)}
          />
        )}
      </div>
      <footer className="site-footer">
        AMIGO SECRETO <span>✧</span> COMPARTILHE AFETO, GUARDE O MISTÉRIO
      </footer>
    </main>
  );
}
