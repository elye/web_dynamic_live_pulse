import { ResultsPage } from "../sessions/ResultsPage";
import { HostContext } from "./HostContext";
import { HostModals } from "./HostModals";
import { AppFooter } from "./layout/AppFooter";
import { Sidebar } from "./layout/Sidebar";
import { StatusBanners } from "./layout/StatusBanners";
import { TopBar } from "./layout/TopBar";
import { LibraryPage } from "./library/LibraryPage";
import { StudioPage } from "./studio/StudioPage";
import { useHostController } from "./useHostController";

export function Host({ cohost = false }: { cohost?: boolean }) {
  const controller = useHostController(cohost);
  const { presenting, fullscreen, page, sessions, room, cohostMode } =
    controller;
  const slideOnly = presenting && fullscreen.fullscreen;
  return (
    <HostContext.Provider value={controller}>
      <div
        className={`app-shell ${presenting ? "presentation-shell" : ""} ${slideOnly ? "slide-only-shell" : ""}`}
      >
        {!cohostMode && !presenting && <Sidebar />}
        <div className="app-main">
          {!slideOnly && <TopBar />}
          {!slideOnly && <StatusBanners />}
          {(page === "studio" && sessions.length > 0) || presenting ? (
            <StudioPage />
          ) : page === "results" ? (
            <ResultsPage room={room} />
          ) : (
            <LibraryPage />
          )}
          {!slideOnly && !cohostMode && <AppFooter />}
        </div>
        <HostModals />
      </div>
    </HostContext.Provider>
  );
}
