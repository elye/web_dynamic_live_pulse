import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Modal } from "../../../components/Modal";
import { crowdGroups, icons, kindHints } from "../../../constants/kinds";
import { labels } from "../../../model";
import { useHost } from "../HostContext";

export function CrowdModal() {
  const { setModal, busy, startCrowdSession } = useHost();
  const [background, setBackground] = useState<File | null>(null);
  const [music, setMusic] = useState<File | null>(null);
  return (
    <Modal title="What should players write?" onClose={() => setModal(null)}>
      <p className="muted crowd-intro">
        Players join, then each writes one question of the type you pick. The
        questions are played in random order, each one showing who wrote it.
      </p>
      <section className="crowd-media" aria-label="Shared presentation media">
        <h3>
          Shared presentation media <span>Optional</span>
        </h3>
        <p className="muted">
          These apply to the host presentation for the whole player-made
          session. Music plays on the host device while the room is live.
        </p>
        <div className="crowd-media-fields">
          <label>
            Background image
            <input
              aria-label="Shared background image"
              type="file"
              accept="image/*"
              onChange={(event) =>
                setBackground(event.target.files?.[0] ?? null)
              }
            />
          </label>
          <label>
            Background music
            <input
              aria-label="Shared session music"
              type="file"
              accept="audio/*"
              onChange={(event) => setMusic(event.target.files?.[0] ?? null)}
            />
          </label>
        </div>
      </section>
      {crowdGroups.map((group) => (
        <section className="question-group" key={group.title}>
          <h3>{group.title}</h3>
          <div className="question-types">
            {group.kinds.map((kind) => {
              const Icon = icons[kind];
              return (
                <button
                  key={kind}
                  disabled={busy}
                  onClick={() => {
                    setModal(null);
                    void startCrowdSession(kind, { background, music });
                  }}
                >
                  <span className={`type-icon type-${kind}`}>
                    <Icon size={25} />
                  </span>
                  <span>
                    <strong>{labels[kind]}</strong>
                    <small>{kindHints[kind]}</small>
                  </span>
                  <ArrowRight size={19} />
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </Modal>
  );
}
